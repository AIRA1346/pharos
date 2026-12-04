/**
 * Pharos — 상세 모달: 판정 요약·사실·의견·축별 점수·사전(제원표·관련작)·과금·근거.
 *
 * 계산은 engine.js, 문구는 i18n.js, 상태는 state.js 에서 가져와 조립만 한다.
 */

import * as engine from './engine.js';
import { t, labeled, days } from './i18n.js';
import { $, L, RULE_INDEX, contract, criteriaVersion, esc, iconHtml, isWorkDomain, num, pct, recordById, safeUrl, settings, state } from './state.js';
import { computeViews, freshnessChip, maintenanceChip, reviewTierChip, ring, storeStarsLabel, storeStarsText } from './catalog.js';
import { render, syncUrl } from './app.js';
import { icon } from './icons.js';
import { correctionFormUrl } from './feedback.js';
import { iconOf, startViewTransition } from './vt.js';

/**
 * 카드(또는 목록 항목)를 눌러 상세를 열 때, 그 카드의 포스터가 모달 아이콘으로 이어지게 한다.
 * origin 은 클릭한 요소(카드) — 없으면 전환 없이 그대로 연다(딥링크·검색 1건 자동 열기 등).
 */
export async function openDetail(id, origin = null) {
  const rec = recordById(id);
  if (!rec) return;
  const arena = state.cat.arena(rec.arenas[0]);
  if (!arena) return;
  // 이미 상세가 열려 있으면(대안·관련작 이동) 모프 없이 내용만 바꾼다 — 이름이 겹치면 전환이 취소된다.
  const from = state.route.item ? null : iconOf(origin);
  if (!from) return revealDetail(id, rec, arena);
  return startViewTransition(() => revealDetail(id, rec, arena), {
    morphFrom: from,
    morphTo: () => $('modalIcon'),
  });
}

async function revealDetail(id, rec, arena) {
  // 📖 도감 모드 — 목록을 그대로 둔 채 상세만 덮는다(모드를 옮기지 않는다).
  if (state.route.view === 'encyclopedia') {
    const mode = state.route.item ? 'replace' : 'push';
    state.route = { ...state.route, item: id };
    syncUrl(mode);
    await showDetail(id, rec.arenas[0]);
    return;
  }
  const patch = {
    view: state.route.view === 'compare' ? 'compare' : 'browse',
    domain: arena.domain,
    category: arena.category,
    arena: arena.id,
    item: id,
  };
  if (state.route.domain === arena.domain && state.route.arena === arena.id) {
    const mode = state.route.item ? 'replace' : 'push';
    state.route = { ...state.route, item: id };
    syncUrl(mode);
    await showDetail(id);
    return;
  }
  const keepCompare = state.route.arena === arena.id ? state.route.compare : [];
  state.route = { ...state.route, ...patch, compare: keepCompare };
  await render();
}

export async function showDetail(id, arenaOverride = null) {
  const rec = recordById(id);
  if (!rec) return;
  const arenaId = arenaOverride || state.route.arena || rec.arenas[0];
  let pool = state.store.get(arenaId);
  if (!pool) pool = await state.store.load(arenaId);
  const item = pool.find((row) => row.id === id);
  if (!item) return;
  const view = computeViews([item])[0];
  const verdictMeta = engine.VERDICT_META[view.recordEval.verdict];
  const pending = view.pending;
  const mediaWork = engine.isMediaDomain(item.domain);
  const fresh = view.fresh;

  state.lastFocus = document.activeElement;
  $('modalIcon').hidden = false;
  $('modalIcon').innerHTML = iconHtml(item, 'detail');
  $('modalTitle').textContent = item.name;
  $('modalDev').textContent = [
    item.developer,
    item.genres?.join(' / '),
    t('modal.assessed', { date: item.assessed_at }),
    L.method(item.method) || item.method,
  ]
    .filter(Boolean)
    .join(' · ');
  $('modalChips').innerHTML = [
    `<span class="chip chip--cat">${esc(state.cat.domainLabel(item.domain))} · ${esc(state.cat.categoryLabel(item.category))}</span>`,
    ...(item.arenas || []).map((aid) => `<span class="chip chip--arena">${esc(state.cat.arenaLabel(aid))}</span>`),
    reviewTierChip(item),
    maintenanceChip(item),
    freshnessChip(item),
    `<span class="chip chip--grade chip--${esc(engine.gradeWeakest(item.data_quality?.overall_grade))}">${esc(
      t('modal.grade', { grade: engine.gradeWeakest(item.data_quality?.overall_grade) }),
    )}</span>`,
  ].join('');

  const bookmarked = state.bookmarks.includes(item.id);
  const saveLabel = bookmarked ? t('modal.unsave', { name: item.name }) : t('modal.save', { name: item.name });
  $('modalActions').innerHTML = `
    <button type="button" class="ghost-btn" data-copy-link title="${esc(t('modal.copyLinkTitle'))}">${esc(t('modal.copyLink'))}</button>
    <button type="button" class="ghost-btn" data-share="${esc(item.id)}">${esc(t('modal.share'))}</button>
    <a class="ghost-btn" href="${correctionUrl(item)}" target="_blank" rel="noopener noreferrer">${esc(t('modal.correction'))}</a>
    <button type="button" class="icon-btn ${bookmarked ? 'is-on' : ''}" data-bookmark="${esc(item.id)}" aria-pressed="${bookmarked}" title="${esc(saveLabel)}" aria-label="${esc(saveLabel)}">${icon(bookmarked ? 'bookmark-check' : 'bookmark')}</button>
    <button type="button" class="icon-btn" id="modalClose" aria-label="${esc(t('modal.detailClose'))}">${icon('x')}</button>`;

  const tierNotice = pending
    ? `<div class="callout callout--pending" role="note">${t('reviewTier.notice')}</div>`
    : '';
  // 📖 도감 모드에서는 사전·제원·출처를 먼저, 점수·판정은 아래에서 참고한다.
  const encyclopediaMode = state.route.view === 'encyclopedia';
  const sections = {
    enc: sectionEncyclopedia(view),
    verdict: sectionVerdict(view, verdictMeta),
    promise: mediaWork ? sectionPromise(view) : '',
    facts: sectionFacts(view),
    opinion: sectionOpinion(view),
    tiers: sectionTiers(view),
    axes: sectionAxes(view),
    alternatives: sectionAlternatives(view),
    reviews: sectionReviews(view),
    money: sectionMoney(view),
    updates: sectionUpdates(view),
    evidence: sectionEvidence(view),
  };
  const order = encyclopediaMode
    ? ['enc', 'facts', 'evidence', 'verdict', 'promise', 'opinion', 'tiers', 'axes', 'alternatives', 'reviews', 'money', 'updates']
    : ['enc', 'verdict', 'promise', 'facts', 'opinion', 'tiers', 'axes', 'alternatives', 'reviews', 'money', 'updates', 'evidence'];
  $('modalBody').innerHTML = [
    tierNotice,
    encyclopediaMode ? `<div class="callout callout--enc" role="note">${esc(t('encmode.detailNote'))}</div>` : '',
    ...order.map((key) => sections[key]),
  ]
    .filter(Boolean)
    .join('');

  const backdrop = $('modalBackdrop');
  backdrop.hidden = false;
  document.body.style.overflow = 'hidden';
  $('modal').focus({ preventScroll: true });
  $('modalBody').scrollTop = 0;
}

export function closeDetail({ silent = false } = {}) {
  const backdrop = $('modalBackdrop');
  if (!backdrop || backdrop.hidden) return;
  if (silent) return hideDetail(true);
  // 닫을 때는 반대로 모달 아이콘 → 목록 카드 포스터로 되돌린다(카드가 아직 화면에 있을 때만).
  const id = state.route.item;
  return startViewTransition(hideDetail, {
    morphFrom: () => $('modalIcon'),
    morphTo: () => (id ? document.querySelector(`[data-item="${id}"] .item-icon`) : null),
  });
}

function hideDetail(silent = false) {
  const backdrop = $('modalBackdrop');
  backdrop.hidden = true;
  document.body.style.overflow = '';
  state.route = { ...state.route, item: null };
  if (!silent) {
    syncUrl('replace');
    if (state.lastFocus && typeof state.lastFocus.focus === 'function') state.lastFocus.focus({ preventScroll: true });
  }
  state.lastFocus = null;
}

function correctionUrl(item) {
  // v3.69 — GitHub 이슈 작성 페이지 대신 구글 폼. 유형과 `작품 이름 · ID` 를 미리 채운다.
  return correctionFormUrl(item);
}

/* --- 📖 기본 정보 · 사전 --- */
/**
 * 평가(점수·티어·판정)와 분리된 사전 섹션.
 * encyclopedia 블록이 있으면 개요·핵심 제원·핵심 특징·관련작·공식 링크를,
 * 없으면 기존 필드(one_liner·developer·release_date·genres·platforms·sources)를
 * 조합한 기본 제원 폴백을 그린다 — 2,000여 전 항목이 같은 자리에서 사전처럼 보인다.
 */

function sectionEncyclopedia(view) {
  const item = view.item;
  const tier = view.recordTier;
  const enc = item.encyclopedia;
  const lines = (value) => String(value || '').split(/\n+/).map((line) => line.trim()).filter(Boolean);
  const paragraphs = (value) =>
    lines(value)
      .map((line) => `<p>${esc(line)}</p>`)
      .join('');

  /* 기본 제원 폴백 — 이미 수집된 사실만 쓴다(새 수치를 만들지 않는다). */
  const fallbackFacts = () => {
    const rows = [];
    if (item.one_liner) rows.push({ key: t('enc.field.overview'), value: item.one_liner });
    if (item.developer || item.publisher) {
      // 개발사와 퍼블리셔가 같은 문자열이면 한 번만 적는다("Coupang Corp. · Coupang Corp." 방지).
      const creator = [...new Set([item.developer, item.publisher].map((v) => String(v || '').trim()).filter(Boolean))];
      rows.push({ key: t(isWorkDomain(item.domain) ? 'enc.field.creator' : 'enc.field.developer'), value: creator.join(' · ') });
    }
    if (item.release_date) rows.push({ key: t('enc.field.release'), value: item.release_date });
    if ((item.genres || []).length) rows.push({ key: t('enc.field.genres'), value: item.genres.join(' · ') });
    if ((item.platforms || []).length) {
      rows.push({
        key: t('enc.field.platforms'),
        value: item.platforms.map((p) => engine.PLATFORM_LABEL[p] || p).join(' · '),
      });
    }
    if (tier?.price?.display) rows.push({ key: t('enc.field.price'), value: tier.price.display });
    const arenas = (item.arenas || []).map((aid) => state.cat.arenaLabel(aid)).filter(Boolean);
    if (arenas.length) rows.push({ key: t('enc.field.arena'), value: arenas.join(' · ') });
    return rows;
  };

  const facts = enc?.key_facts?.length ? enc.key_facts : fallbackFacts();
  const factsHtml = facts.length
    ? `<dl class="enc-facts">${facts
        .map(
          (row) => `<div class="enc-fact"><dt>${esc(row.key)}</dt><dd>${esc(row.value)}${
            row.note ? `<span class="enc-fact-note">${esc(row.note)}</span>` : ''
          }</dd></div>`,
        )
        .join('')}</dl>`
    : '';

  const highlights = enc?.highlights || [];
  const highlightsHtml = highlights.length
    ? `<div class="enc-block"><p class="mini-label">${esc(t('enc.highlightsLabel'))}</p><ul class="enc-highlights">${highlights
        .map((line) => `<li>${esc(line)}</li>`)
        .join('')}</ul></div>`
    : '';

  const related = (enc?.related || []).filter((row) => recordById(row.id));
  const relatedHtml = related.length
    ? `<div class="enc-block"><p class="mini-label">${esc(t('enc.relatedLabel'))}</p>
        <div class="enc-related">${related
          .map((row) => {
            const rec = recordById(row.id);
            const name = rec?.name || row.id;
            const relation = t(`enc.relation.${row.relation}`);
            return `<button type="button" class="enc-rel" data-item="${esc(row.id)}" aria-label="${esc(
              t('enc.jump', { name }),
            )}">${iconHtml(rec || { name }, 'small')}<span class="enc-rel-body"><span class="enc-rel-name">${esc(
              name,
            )}</span><span class="enc-rel-meta"><span class="enc-rel-type enc-rel-type--${esc(row.relation)}">${esc(
              relation,
            )}</span>${row.note ? ` · ${esc(row.note)}` : ''}</span></span><span class="enc-rel-arrow" aria-hidden="true">→</span></button>`;
          })
          .join('')}</div>
        <p class="m-sec-note">${esc(t('enc.relatedNote'))}</p></div>`
    : '';

  const links = (enc?.official_links || []).filter((row) => safeUrl(row.url));
  const linksHtml = links.length
    ? `<div class="enc-block"><p class="mini-label">${esc(t('enc.linksLabel'))}</p><div class="enc-links">${links
        .map(
          (row) => `<a class="enc-link" href="${esc(safeUrl(row.url))}" target="_blank" rel="noopener noreferrer"><span>${esc(
            row.label,
          )}</span><span aria-hidden="true">↗</span></a>${row.note ? `<span class="enc-link-note">${esc(row.note)}</span>` : ''}`,
        )
        .join('')}</div></div>`
    : '';

  const sources = item.sources || [];
  const sourcesHtml =
    !enc && sources.length
      ? `<div class="enc-block"><p class="mini-label">${esc(t('enc.field.sources'))}</p><div class="enc-sources">${sources
          .map((source) => {
            const url = safeUrl(source.url);
            const label = esc(source.title);
            return url
              ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`
              : `<span>${label}</span>`;
          })
          .join('')}</div></div>`
      : '';

  const summaryHtml = enc?.summary
    ? `<div class="enc-summary">${paragraphs(enc.summary)}</div>`
    : '';

  return `
  <section class="m-sec" id="secEncyclopedia">
    <div class="m-sec-head"><span class="sec-num">📖</span><h3>${esc(t('enc.title'))}</h3>
      <span class="pill pill--${enc ? 'beam' : 'muted'}">${esc(t(enc ? 'enc.badge.book' : 'enc.badge.fallback'))}</span>
    </div>
    ${enc ? '' : `<p class="m-sec-note">${esc(t('enc.fallbackNote'))}</p>`}
    ${summaryHtml}
    ${factsHtml}
    ${highlightsHtml}
    ${relatedHtml}
    ${linksHtml}
    ${sourcesHtml}
  </section>`;
}

/* --- 01 판정 요약 --- */
function sectionVerdict(view, verdictMeta) {
  const e = view.recordEval;
  const pending = view.pending;
  const mediaWork = engine.isMediaDomain(view.item.domain);
  const rule = ruleDescription(e);
  const signals = e.axisStates
    .map((axis) =>
      `<span class="sig-pill sig-pill--${pending ? 'pending' : esc(axis.signal)}"${pending ? ` title="${esc(t('pending.axisNote'))}"` : ''}>${
        pending ? '' : `${esc(engine.SIGNAL_META[axis.signal]?.emoji || '')} `
      }${esc(axis.label)} <b>${axis.score ?? '—'}</b></span>`,
    )
    .join('');
  const filterChips = mediaWork
    ? `<span class="muted">${esc(t('media.tierNoFilters'))}</span>`
    : e.filterChecks.filter((f) => f.enabled).map(filterPill).join('');
  const heroStatus = pending
    ? `<span class="hero-verdict hero-verdict--pending" title="${esc(engine.PENDING_META.title)}">${esc(t('pending.short'))}</span>`
    : `<span class="hero-verdict hero-verdict--${verdictMeta.tone}">${verdictMeta.emoji} ${verdictMeta.label}</span>`;
  const heroOneLiner = pending
    ? view.item.one_liner || view.recordTier?.one_liner || ''
    : view.recordTier?.one_liner || view.item.verdict?.one_liner || view.item.one_liner;

  return `
  <section class="m-sec" id="secVerdict">
    <div class="m-sec-head"><span class="sec-num">01</span><h3>${esc(t('modal.sec1'))}</h3>
      ${pending
        ? `<span class="pill pill--pending" title="${esc(engine.PENDING_META.title)}">${esc(t('pending.badge'))}</span>`
        : `<span class="pill pill--beam">${esc(view.recordTier?.label || t('verdict.representative'))}</span>`}
      ${view.cheapest ? `<span class="pill pill--sea">${esc(t('verdict.cheapest', { tier: view.cheapest.label }))}</span>` : ''}
      ${!pending && view.recordEval.optionalMonetization ? `<span class="pill pill--sea">${esc(t('verdict.optional'))}</span>` : ''}
      <span class="pill pill--${view.fresh.stale ? 'warn' : 'ok'}">${esc(
        view.fresh.stale ? view.fresh.label : t('verdict.fresh', { n: days(view.fresh.elapsed) }),
      )}</span>
    </div>
    ${view.fresh.stale
      ? `<div class="callout callout--warn">${t('verdict.staleCallout', {
          date: esc(view.fresh.assessedAt),
          days: view.fresh.elapsed,
          limit: view.fresh.limit,
        })}</div>`
      : ''}
    <div class="verdict-hero verdict-hero--${pending ? 'pending' : verdictMeta.tone}">
      <div class="hero-score">
        <div class="score">${ring(e.score ?? 0)}
          <div class="score-inner"><span class="score-num">${e.score != null ? e.score.toFixed(1) : '—'}</span><span class="score-cap">${esc(t(pending ? 'pending.scoreLabel' : 'card.weighted'))}</span></div>
        </div>
        ${heroStatus}
      </div>
      <div class="hero-body">
        <p class="hero-oneliner">${esc(heroOneLiner)}</p>
        <div class="hero-signals">${signals}</div>
        ${pending
          ? `<p class="rule-line">${esc(t('pending.ruleNote'))}</p>`
          : `<p class="rule-line">${t('verdict.rule', {
              rule: esc(rule.short),
              weak: e.weakFails.length ? esc(t('verdict.weakWarn')) : '',
              unknown: e.unknowns ? esc(t('verdict.unknownAxes', { n: e.unknowns })) : '',
            })}</p>`}
        <div class="m-sec-note">${mediaWork
          ? esc(t('media.accessNote'))
          : pending
            ? esc(t('pending.filtersNote'))
            : t('verdict.activeFilters', { chips: filterChips || `<span class="muted">${esc(t('verdict.noFilters'))}</span>` })}</div>
      </div>
    </div>
    ${pending ? `<div class="callout callout--pending">${t('pending.heroNote')}</div>` : ''}
    ${arenaNotesHtml(view.item)}
    ${renderCalc(view)}
  </section>`;
}

/* --- 01-1 작품 기준(미디어 약속) — 소프트웨어 하드 필터 대신 완결성·감상 경로·조건·작품성 --- */
function sectionPromise(view) {
  const item = view.item;
  const e = view.recordEval;
  const life = engine.MAINTENANCE_STATUS_META[item.maintenance_status];
  const routes = (item.platforms || []).map((p) => engine.PLATFORM_LABEL[p] || p).filter(Boolean);
  const condOf = (key) => {
    const value = item.flags?.[key]?.value;
    if (value === 'yes') return t('media.condYes');
    if (value === 'no') return t('media.condNo');
    return t('media.condUnknown');
  };
  const access = `${t('media.condSubscription')} ${condOf('subscription_required')} · ${t('media.condAccount')} ${condOf('account_required')}`;
  const craft = e.axisStates.find((axis) => axis.key === 'ai_review');
  return `
  <section class="m-sec" id="secPromise">
    <div class="m-sec-head"><span class="sec-num">${esc(t('media.critNum'))}</span><h3>${esc(t('media.critTitle'))}</h3>
      <span class="pill pill--promise">${esc(t('promise.media.chip'))}</span>
    </div>
    <p class="m-sec-note">${t('promise.media.detailNote')}</p>
    <dl class="kv media-crit">
      <dt>${esc(t('media.critCompletion'))}</dt><dd>${esc(life?.label || '—')}${item.maintenance_note ? `<span class="muted"> · ${esc(item.maintenance_note)}</span>` : ''}</dd>
      <dt>${esc(t('media.critRoutes'))}</dt><dd>${routes.length ? esc(routes.join(' · ')) : esc(t('media.condUnknown'))}</dd>
      <dt>${esc(t('media.critAccess'))}</dt><dd>${esc(access)}</dd>
      <dt>${esc(t('media.critCraft'))}</dt><dd>${craft ? `${craft.score ?? '—'} · ${esc(engine.SIGNAL_META[craft.signal]?.label || '')}` : '—'}</dd>
    </dl>
  </section>`;
}

function arenaNotesHtml(item) {
  const ids = item.arenas || [];
  if (!ids.length) return '';
  const notes = item.arena_notes || {};
  return `
    <div class="arena-notes">
      <p class="mini-label">${esc(t('verdict.arenaNotes'))}</p>
      ${ids
        .map(
          (id) => `<div class="arena-note"><span class="chip chip--arena">${esc(state.cat.arenaLabel(id))}</span><p>${esc(
            notes[id] || t('verdict.noArenaNote'),
          )}</p></div>`,
        )
        .join('')}
    </div>`;
}

function filterPill(check) {
  const exempt = check.status === 'exempt';
  const optional = check.status === 'fail' && check.optional;
  const tone = exempt
    ? 'ok'
    : optional
      ? 'sea'
      : check.status === 'fail'
        ? (check.enabled ? 'bad' : 'warn')
        : check.status === 'unknown'
          ? 'muted'
          : 'ok';
  const mark = exempt
    ? t('filter.mark.exempt')
    : optional
      ? t('filter.mark.optional')
      : check.status === 'fail'
        ? t('filter.mark.fail')
        : check.status === 'unknown'
          ? t('filter.mark.unknown')
          : t('filter.mark.pass');
  return `<span class="pill pill--${tone}" title="${esc(check.note)}">${check.enabled ? '' : t('filter.off')}${esc(check.label)} ${esc(mark)}${
    exempt ? esc(t('filter.exemptSuffix')) : ''
  }${check.status === 'fail' ? ` (${esc(engine.gradeWeakest(check.grade))})` : ''}</span>`;
}

function ruleDescription(evaluation) {
  const rules = contract().verdict_rules || [];
  const index = RULE_INDEX[evaluation.rule] ?? 0;
  const shortMap = {
    1: t('rule.short.1'),
    '1w': t('rule.short.1w'),
    '1c': t('rule.short.1c'),
    2: t('rule.short.2', { n: evaluation.reds }),
    3: t('rule.short.3'),
    4: t('rule.short.4', { n: evaluation.yellows }),
    5: t('rule.short.5', { score: evaluation.score?.toFixed(1), n: evaluation.yellows }),
    6: t('rule.short.6'),
  };
  return { short: shortMap[evaluation.rule] || shortMap[6], raw: (rules[index] || '').replace(/^\s*\d+\.\s*/, ''), index };
}

export function calcRuleText(i) {
  const text = t(`rule.text.${i}`);
  return text.startsWith('rule.text.') ? '' : text;
}

function renderCalc(view) {
  const e = view.recordEval;
  const pending = view.pending;
  const mediaWork = engine.isMediaDomain(view.item.domain);
  const rules = (contract().verdict_rules || []).map((rule) => rule.replace(/^\s*\d+\.\s*/, ''));
  const activeIndex = ruleDescription(e).index;
  const contributions = e.axisStates.filter((axis) => axis.weight > 0 && axis.score != null);
  const maxPart = Math.max(...contributions.map((axis) => axis.weight * axis.score), 1);
  const lines = contributions
    .map(
      (axis) => `
      <div class="calc-line">
        <span class="calc-label">${esc(axis.label)} ${pct(axis.weight)}</span>
        <span class="calc-bar"><span style="width:${((axis.weight * axis.score) / maxPart) * 100}%"></span></span>
        <span class="calc-val">${axis.weight.toFixed(2)} × ${axis.score} = ${(axis.weight * axis.score).toFixed(2)}</span>
      </div>`,
    )
    .join('');
  const disabled = e.filterChecks.filter((f) => !f.enabled);

  return `
    <details class="calc-block" ${!pending && (e.verdict === 'avoid' || e.weakFails.length) ? 'open' : ''}>
      <summary class="calc-summary">${esc(t('verdict.calcOpen', {
        w: pct(e.denominator),
        n: mediaWork ? 1 : e.filterChecks.filter((f) => f.enabled).length,
        mode: e.strict ? t('verdict.modeStrict') : t('verdict.modeRelaxed'),
      }))}</summary>
      <div class="calc">
        <p class="mini-label" style="margin:10px 0 4px">${esc(t('verdict.calcScore'))}</p>
        ${lines || `<p class="muted">${esc(t('verdict.noScore'))}</p>`}
        <div class="calc-total"><span>Σ(w×s) = ${e.numerator.toFixed(2)} · Σw = ${e.denominator.toFixed(2)}</span><b>${e.score != null ? e.score.toFixed(2) : '—'}</b></div>
        ${mediaWork
          ? `<p class="mini-label" style="margin:12px 0 4px">${esc(t('media.critTitle'))}</p>
             <p class="m-sec-note">${t('promise.media.detailNote')}</p>`
          : `<p class="mini-label" style="margin:12px 0 4px">${t('verdict.calcFilters', { tier: esc(e.tierId) })}</p>
             <div class="tag-cloud">${e.filterChecks.filter((f) => f.enabled).map(filterPill).join('') || `<span class="muted">${esc(t('verdict.noFilters'))}</span>`}</div>
             ${e.blocking.length ? `<div class="callout callout--bad">${t('verdict.blocked', { list: e.blocking.map((f) => `${esc(f.label)}(${esc(engine.gradeWeakest(f.grade))})`).join(' · ') })}</div>` : ''}
             ${e.optionalFails.length ? `<div class="callout callout--warn">${t('verdict.optionalFails', { list: e.optionalFails.map((f) => `${esc(f.label)}(${esc(engine.gradeWeakest(f.grade))})`).join(' · ') })}</div>` : ''}
             ${e.weakFails.length ? `<div class="callout callout--warn">${t('verdict.weakFails', { list: e.weakFails.map((f) => `${esc(f.label)}(${esc(engine.gradeWeakest(f.grade))})`).join(' · ') })}</div>` : ''}
             ${disabled.length ? `<details><summary class="calc-summary">${esc(t('verdict.disabledFilters', { n: disabled.length }))}</summary><div class="tag-cloud" style="margin-top:6px">${disabled.map(filterPill).join('')}</div></details>` : ''}
             <p class="mini-label" style="margin:12px 0 4px">${esc(t('verdict.calcRules'))}</p>
             <ol class="rules">${rules
               .map((rule, i) => `<li class="${i === activeIndex ? 'is-active' : ''}" title="${esc(calcRuleText(i) || rule)}">${esc(calcRuleText(i) || rule)}</li>`)
               .join('')}</ol>
             ${pending
               ? `<p class="table-note">${esc(t('pending.ruleNote'))}</p>`
               : `<p class="table-note">${t('verdict.defaultSet', {
                   set: esc((contract().default_enabled_filters || []).join(', ')),
                   result: engine.defaultBlocked(view.item, view.recordTier, contract()) ? esc(t('verdict.avoid')) : esc(t('verdict.pass')),
                   stored: esc(engine.VERDICT_META[e.storedVerdict]?.label || e.storedVerdict),
                 })}</p>`}`}
      </div>
    </details>`;
}

/* --- 02 사실(Fact) --- */
function sectionFacts(view) {
  const item = view.item;
  const ads = item.monetization?.ads || {};
  const iap = item.monetization?.iap || {};
  const tier = view.recordTier;
  const work = engine.isMediaDomain(item.domain);
  // v3.75 — 가격 표시에 라벨(예: `무료`)이 그대로 겹쳐 `무료 (무료)` 처럼 두 번 나오지 않게 한다.
  const priceDisplay = tier?.price?.display || '—';
  const priceBits = [];
  if (tier?.label && tier.label !== priceDisplay) priceBits.push(tier.label);
  const kindText = tier?.kind ? (engine.KIND_LABEL[tier.kind] || '') : '';
  if (kindText && kindText !== tier?.label && kindText !== priceDisplay) priceBits.push(kindText);
  const priceLabel = priceBits.join(' · ');
  // 미디어는 외부 평점을 쓰지 않는다(v0.8.0) — 누적 별점 행 자체를 두지 않는다.
  const hasRating = Boolean(item.review_snapshot?.platforms?.length);
  const stars = storeStarsText(item);
  const starsLabel = storeStarsLabel(item);
  const rows = [
    [t(isWorkDomain(item.domain) ? 'facts.creator' : 'facts.developer'), `${esc(item.developer)}<br><span class="muted">${(item.platforms || [])
      .map((p) => esc(engine.PLATFORM_LABEL[p] || p))
      .join(' · ')}${item.release_date ? ` · ${esc(t('facts.released', { date: item.release_date }))}` : ''}</span>`],
    [t('facts.price'), `${esc(priceDisplay)}${priceLabel ? `<br><span class="muted">${esc(priceLabel)}</span>` : ''}`],
    // v3.59 — 미디어는 스토어 광고·확률형 표기 대신 완결성을 사실로 적는다.
    ...(work
      ? [[t('media.critCompletion'), esc(engine.MAINTENANCE_STATUS_META[item.maintenance_status]?.label || '—')]]
      : [
          [t('facts.storeAds'), ads.store_declares_ads === true ? t('modal.yes') : ads.store_declares_ads === false ? t('modal.no') : t('modal.na')],
          [t('facts.randomItems'), esc(engine.TRI_LABEL[iap.random_items] || t('modal.na'))],
        ]),
    [t('facts.latestUpdate'), `${esc(item.update_profile?.latest_update || t('modal.na'))}${
      item.update_profile?.latest_update_platform
        ? ` · ${esc(engine.PLATFORM_LABEL[item.update_profile.latest_update_platform] || item.update_profile.latest_update_platform)}`
        : ''
    }`],
    ...(hasRating ? [[starsLabel, stars]] : []),
    [t('facts.assessed'), esc(item.assessed_at)],
  ];
  return `
  <section class="m-sec" id="secFacts">
    <div class="m-sec-head"><span class="sec-num">02</span><h3>${esc(t('modal.sec2'))}</h3>
      <span class="pill pill--ok">${esc(t('facts.badge'))}</span>
    </div>
    <p class="m-sec-note">${t('facts.note')}</p>
    <div class="table-wrap">
      <table class="data fact-table">
        <tbody>${rows.map(([label, value]) => `<tr><th scope="row">${esc(label)}</th><td>${value}</td></tr>`).join('')}</tbody>
      </table>
    </div>
    <p class="table-note">${esc(t('facts.tableNote'))}</p>
  </section>`;
}

/* --- 03 의견(Opinion) --- */
function sectionOpinion(view) {
  const item = view.item;
  const e = view.recordEval;
  const isPendingItem = view.pending;
  const reasons = isPendingItem ? (item.verdict?.reasons || []).filter((row) => !/^(추천|조건부|거름)\s*—/.test(String(row))) : (item.verdict?.reasons || []);
  const conditions = item.verdict?.condition_notes || [];
  const ai = item.axes?.ai_review;
  return `
  <section class="m-sec" id="secOpinion">
    <div class="m-sec-head"><span class="sec-num">03</span><h3>${esc(t('modal.sec3'))}</h3>
      <span class="pill pill--warn">${esc(t('opinion.badge'))}</span>
    </div>
    <p class="m-sec-note">${t('opinion.note', { v: esc(criteriaVersion()) })}</p>
    ${view.pending ? `<p class="m-sec-note">${esc(t('pending.opinionNote'))}</p>` : ''}
    <div class="opinion-grid">
      <article class="opinion-card">
        <h4>${esc(t(isPendingItem ? 'pending.reasonsTitle' : 'opinion.reasons'))}</h4>
        ${reasons.length ? `<ul class="list">${reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : `<p class="muted">${esc(t('opinion.noReasons'))}</p>`}
        ${conditions.length ? `<div class="callout callout--warn"><b>${esc(t('opinion.conditions'))}</b><ul class="list list--muted">${conditions
          .map((n) => `<li>${esc(n)}</li>`)
          .join('')}</ul></div>` : ''}
      </article>
      <article class="opinion-card">
        <h4>${esc(t('opinion.aiSummary'))} <span class="chip chip--grade chip--${esc(engine.gradeWeakest(ai?.evidence_grade))}">${esc(
          t('axes.evidence', { grade: engine.gradeWeakest(ai?.evidence_grade || 'unknown') }),
        )}</span></h4>
        <p class="axis-summary">${esc(ai?.summary || t('opinion.noAi'))}</p>
        <p class="source-meta">${esc(t(isPendingItem ? 'pending.deductions' : 'opinion.deductions'))}</p>
      </article>
      <article class="opinion-card">
        <h4>${esc(t('opinion.fit'))}</h4>
        <p class="axis-summary">${esc(
          (item.taste_tags || []).length
            ? t('opinion.fitLine', { tags: (item.taste_tags || []).map((tag) => L.tag(tag)).join(' · ') })
            : t('opinion.noTags'),
        )}</p>
        ${e.reds ? `<p class="source-meta">${esc(t('opinion.redNote', { n: e.reds }))}</p>` : ''}
      </article>
    </div>
    <p class="m-sec-note">${t('opinion.correction', { url: correctionUrl(item) })}</p>
  </section>`;
}

/* --- 04 티어별 --- */
function sectionTiers(view) {
  const pending = view.pending;
  const mediaWork = engine.isMediaDomain(view.item.domain);
  const lifeLabel = engine.MAINTENANCE_STATUS_META[view.item.maintenance_status]?.label || '—';
  const rows = view.tierEvals
    .map(({ tier, evaluation }) => {
      const meta = engine.VERDICT_META[evaluation.verdict];
      const allFails = evaluation.filterChecks.filter((f) => f.status === 'fail');
      const fails = allFails.length
        ? allFails
            .map(
              (f) =>
                `${f.enabled ? '' : `<span class="muted">${esc(t('tiers.offNote'))}</span>`}${esc(f.label)} <b>${esc(
                  engine.gradeWeakest(f.grade),
                )}</b>${f.optional ? ` <span class="pill pill--sea">${esc(t('filter.mark.optional'))}</span>` : ''}${f.weakGrade && !evaluation.strict ? ` <span class="muted">${esc(t('tiers.weakEvidence'))}</span>` : ''}`,
            )
            .join('<br>')
        : '<span class="muted">—</span>';
      const verdictCell = pending
        ? `<span class="pill pill--pending" title="${esc(engine.PENDING_META.title)}">${esc(t('pending.short'))}</span><div class="source-meta">${esc(t('pending.tierNote'))}</div>`
        : `<span class="pill pill--${meta.tone}">${meta.emoji} ${meta.label}</span><div class="source-meta">${esc(
            t('tiers.recorded', { verdict: engine.VERDICT_META[evaluation.storedVerdict]?.label || evaluation.storedVerdict }),
          )}</div>${
            evaluation.optionalFails.length
              ? `<div class="source-meta">${esc(t('verdict.optional'))}</div>`
              : ''
          }`;
      // v3.59 — 미디어는 소프트웨어 하드 필터 대신 작품 기준(완결성)을 보여 준다.
      const filtersCell = mediaWork ? `<span class="muted">${esc(t('media.tierFilters', { v: lifeLabel }))}</span>` : fails;
      return `
      <tr>
        <td class="tier-name">
          <div>${esc(tier.label)}${tier.tier_id === view.recordTier?.tier_id ? ` <span class="pill pill--beam">${esc(t('tiers.main'))}</span>` : ''}${
            tier.recommended_path ? ` <span class="pill pill--sea">${esc(t('tiers.cheapest'))}</span>` : ''
          }</div>
          <div class="source-meta">${esc(tier.tier_id)} · ${esc(engine.KIND_LABEL[tier.kind] || tier.kind)}</div>
          ${(tier.limits || []).length ? `<div class="source-meta">${esc(t('tiers.limits', { limits: tier.limits.join(', ') }))}</div>` : ''}
        </td>
        <td>${esc(tier.price?.display || '—')}</td>
        <td>${verdictCell}</td>
        <td class="num">${evaluation.score != null ? evaluation.score.toFixed(1) : '—'}</td>
        <td>${filtersCell}</td>
        <td>${esc(tier.one_liner || '')}</td>
      </tr>`;
    })
    .join('');

  return `
  <section class="m-sec">
    <div class="m-sec-head"><span class="sec-num">04</span><h3>${esc(t(pending ? 'modal.sec4.pending' : mediaWork ? 'media.tiersTitle' : 'modal.sec4'))}</h3>
      <span class="pill">${esc(t('tiers.badge', { n: view.tierEvals.length }))}</span>
    </div>
    <p class="m-sec-note">${esc(pending ? t('pending.tiersNote') : mediaWork ? t('media.tiersNote') : t('tiers.note'))}</p>
    <div class="table-wrap">
      <table class="data tier-table">
        <thead><tr><th>${esc(t('tiers.name'))}</th><th>${esc(t('tiers.price'))}</th><th>${esc(t('tiers.verdict'))}</th><th>${esc(t('tiers.score'))}</th><th>${esc(mediaWork ? t('media.critTitle') : t('tiers.filters'))}</th><th>${esc(t('tiers.oneLiner'))}</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  </section>`;
}

/* --- 05 축별 --- */
function isMediaWork(item) {
  return ['movie', 'anime', 'manga'].includes(item?.domain);
}

function sectionAxes(view) {
  const pending = view.pending;
  const cards = view.recordEval.axisStates
    .map((axis) => {
      const meta = engine.SIGNAL_META[axis.signal] || engine.SIGNAL_META.unknown;
      const tone = pending ? 'pending' : axis.signal === 'green' ? 'ok' : axis.signal === 'yellow' ? 'warn' : axis.signal === 'red' ? 'bad' : 'muted';
      return `
      <article class="axis-card">
        <div class="axis-card-head">
          <h4>${esc(axis.label)}${axis.profileScoped ? ` <small>${esc(t('axes.profileOnly'))}</small>` : ''}</h4>
          <span class="axis-score axis-score--${pending ? 'pending' : esc(axis.signal)}">${axis.score ?? '—'}</span>
        </div>
        <div class="axis-meta">
          <span class="pill pill--${tone}"${pending ? ` title="${esc(t('pending.scoreTitle'))}"` : ''}>${pending ? esc(t('pending.scoreLabel')) : `${meta.emoji} ${meta.label}`}</span>
          <span class="pill">${esc(t('axes.evidence', { grade: engine.gradeWeakest(axis.evidenceGrade || 'unknown') }))}</span>
          <span class="pill">${esc(t('axes.confidence', { level: { high: t('axes.confidenceHigh'), medium: t('axes.confidenceMedium'), low: t('axes.confidenceLow') }[axis.confidence] || '—' }))}</span>
          ${axis.source === 'tier' ? `<span class="pill pill--beam">${esc(t('axes.tierOverride'))}</span>` : ''}
          ${axis.profileScoped && axis.weight <= 0 ? `<span class="pill">${esc(t('axes.weightZero'))}</span>` : ''}
        </div>
        <p class="axis-summary">${esc(axis.summary || axis.note || t('axes.noSummary'))}</p>
        ${axis.overrideScore != null && axis.axisScore !== axis.overrideScore
          ? `<p class="source-meta">${esc(t('axes.overrideNote', { base: axis.axisScore, score: axis.overrideScore, note: axis.note }))}</p>`
          : ''}
        ${(axis.sourceIds || []).length ? `<div class="axis-meta">${sourceChips(axis.sourceIds, view.item)}</div>` : ''}
      </article>`;
    })
    .join('');
  return `
  <section class="m-sec">
    <div class="m-sec-head"><span class="sec-num">05</span><h3>${esc(t('modal.sec5'))}</h3>
      <span class="pill">${pending ? esc(t('pending.scoreLabel')) : `🟢 ≥ ${contract().signal_thresholds?.green_min ?? 75} · 🟡 ≥ ${contract().signal_thresholds?.yellow_min ?? 50}`}</span>
    </div>
    <div class="axis-grid">${cards}</div>
    ${pending ? `<p class="m-sec-note">${esc(t('pending.axisNote'))}</p>` : ''}
    ${isMediaWork(view.item)
      ? `<p class="m-sec-note">${esc(t('axes.mediaNote'))}</p><p class="m-sec-note">${esc(t('axes.mediaCraftNote'))}</p>`
      : ''}
    ${view.item.one_liner ? `<p class="m-sec-note">${esc(t('axes.note', { text: view.item.one_liner }))}</p>` : ''}
    ${scoreNoteHtml(view.item)}
  </section>`;
}

/** v0.5.0 산정 메모 — 점수 원칙(표본 규모 검증·객관 비편향)이 어떻게 적용됐는지 보인다. */
function scoreNoteHtml(item) {
  const notes = item.score_notes || {};
  const rows = [
    ['user_rating', labeled('axis', 'user_rating', 'User Rating')],
    ['objective', labeled('axis', 'objective', 'Objective Trust')],
    ['ai_review', labeled('axis', 'ai_review', 'AI Review')],
  ].filter(([key]) => notes[key]);
  if (!rows.length) return '';
  return `<div class="callout callout--ok"><b>${esc(t('axes.scoreNotes', { v: criteriaVersion() }))}</b>${rows
    .map(([key, label]) => `<p class="m-sec-note"><b>${esc(label)}</b> — ${esc(notes[key])}</p>`)
    .join('')}</div>`;
}

function sourceChips(ids, item) {
  const map = new Map((item.sources || []).map((s) => [s.id, s]));
  return ids
    .map((id) => {
      const source = map.get(id);
      if (!source) return `<span class="pill">${esc(id)}</span>`;
      const url = safeUrl(source.url);
      const title = `${source.title} (${source.type} · ${source.grade})`;
      return url
        ? `<a class="pill" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="${esc(title)}">${esc(id)} ↗</a>`
        : `<span class="pill" title="${esc(title)}">${esc(id)}</span>`;
    })
    .join('');
}

/* --- 06 대체제 --- */
function similarityTitle(entry) {
  const bits = [];
  if (entry.shared?.genres?.length) bits.push(t('alt.whyGenres', { list: entry.shared.genres.join(' · ') }));
  if (entry.shared?.tags?.length) {
    bits.push(t('alt.whyTags', { list: entry.shared.tags.map((tag) => labeled('tag', tag, tag)).join(' · ') }));
  }
  if ((entry.similarityParts?.curated ?? 0) >= 0.5) bits.push(t('alt.whyCurated'));
  if ((entry.similarityParts?.money ?? 0) >= 0.9) bits.push(t('alt.whyMoney'));
  return t('alt.simTitle', {
    score: Math.round((entry.similarity || 0) * 100),
    why: bits.length ? bits.join(' — ') : t('alt.whySameArena'),
  });
}

function sectionAlternatives(view) {
  const item = view.item;
  // v3.59 — 미검수 항목에는 판정이 없으므로 '대체제'를 권하지 않는다(검수 후 조건부·거름이면 다시 보인다).
  if (view.pending) return '';
  const pool = state.store.get(state.route.arena) || [];
  const alts = engine.alternatives(item, pool, settings()).slice(0, 3);
  if (!alts.length) return '';
  const isBad = view.recordEval.verdict !== 'recommend';
  return `
  <section class="m-sec" id="secAlternatives">
    <div class="m-sec-head"><span class="sec-num">06</span><h3>${esc(view.pending ? t('pending.alternativesTitle') : isBad ? t('modal.sec6a') : t('modal.sec6b'))}</h3>      <span class="pill pill--sea">${esc(t('alt.scope', { arena: state.cat.arenaLabel(state.route.arena) }))}</span>
    </div>
    <p class="m-sec-note">${esc(t('alt.note'))}</p>
    <div class="alt-list">
      ${alts
        .map((entry) => {
          const { item: alt, tier, evaluation, similarity } = entry;
          return `
        <button type="button" class="alt-row" data-action="item" data-item="${esc(alt.id)}">
          <span class="alt-name">${iconHtml(alt, 'small')}<span class="search-row-text">${esc(alt.name)}</span></span>
          <span class="alt-tier">${esc(tier?.label || '')}</span>
          <span class="alt-sim" title="${esc(similarityTitle(entry))}">${esc(t('alt.sim', { score: Math.round((similarity || 0) * 100) }))}</span>
          <span class="alt-score">${evaluation.score?.toFixed(1) ?? '—'}</span>
          <span class="verdict verdict--${engine.VERDICT_META[evaluation.verdict].tone}">${engine.VERDICT_META[evaluation.verdict].emoji} ${
            engine.VERDICT_META[evaluation.verdict].label
          }</span>
          <span class="alt-more">${esc(t('alt.see'))}</span>
        </button>`;
        })
        .join('')}
    </div>
  </section>`;
}

/* --- 07 리뷰 --- */
function sectionReviews(view) {
  const snapshot = view.item.review_snapshot;
  if (!snapshot) return '';
  const sample = engine.reviewSampleCheck(view.item, contract());
  const rows = (snapshot.platforms || [])
    .map((platform) => {
      const { cumulative, recent, gap } = engine.reviewGap(platform);
      const gapTone = gap == null ? '' : gap <= -15 ? 'bad' : gap <= -5 ? 'warn' : gap >= 5 ? 'ok' : '';
      const metricMeta = (metric) =>
        metric ? `${metric.window || t('reviews.periodUnknown')} · ${engine.reviewToHundred(metric.value, metric.scale)?.toFixed(1)}/100 · ${t('axes.evidence', { grade: engine.gradeWeakest(metric.evidence_grade) })}` : '';
      const metricValue = (metric) =>
        metric
          ? `${metric.value}${metric.scale === 'percent' ? '%' : metric.scale === 'stars5' ? '★' : metric.scale === 'out_of_100' ? '/100' : '/10'} <span class="muted">· ${esc(t('reviews.count', { n: num(metric.count) }))}</span>`
          : `<span class="muted">${esc(t('reviews.none'))}</span>`;
      const gapState = gap == null ? '' : gap <= -15 ? t('reviews.gapDamaged') : gap <= -5 ? t('reviews.gapDown') : gap >= 5 ? t('reviews.gapUp') : t('reviews.gapStable');
      return `
      <div class="review-row">
        <div class="review-top">
          <h4>${esc(engine.PLATFORM_LABEL[platform.platform] || platform.platform)}</h4>
          ${
            gap == null
              ? `<span class="review-gap">${esc(t('reviews.noRecent'))}</span>`
              : `<span class="review-gap review-gap--${gapTone}">${t('reviews.gap', { gap: `${gap > 0 ? '+' : ''}${gap.toFixed(1)}`, state: esc(gapState) })}</span>`
          }
        </div>
        <div class="review-bars">
          <div class="bar-row"><span class="bar-label">${esc(t('reviews.cumulative'))}</span><span class="bar-track"><span class="bar-fill bar-fill--cum" style="width:${Math.max(0, Math.min(100, cumulative ?? 0))}%"></span></span><span class="bar-value">${metricValue(platform.cumulative)}</span></div>
          <div class="bar-row"><span class="bar-label">${esc(t('reviews.recent'))}</span><span class="bar-track"><span class="bar-fill bar-fill--recent" style="width:${Math.max(0, Math.min(100, recent ?? 0))}%"></span></span><span class="bar-value">${metricValue(platform.recent)}</span></div>
        </div>
        <p class="review-meta">${esc(t('reviews.metaCumulative', { meta: metricMeta(platform.cumulative) }))}</p>
        ${platform.recent ? `<p class="review-meta">${esc(t('reviews.metaRecent', { meta: metricMeta(platform.recent) }))}</p>` : ''}
        ${platform.note ? `<p class="money-note">${esc(platform.note)}</p>` : ''}
      </div>`;
    })
    .join('');

  return `
  <section class="m-sec">
    <div class="m-sec-head"><span class="sec-num">07</span><h3>${esc(t('modal.sec7'))}</h3>
      <span class="pill ${sample.needsDowngrade ? 'pill--bad' : 'pill--ok'}">${esc(t('reviews.minSample', {
        n: sample.min,
        state: sample.needsDowngrade ? t('reviews.minSampleShort', { n: sample.insufficient.length }) : t('reviews.minSampleOk'),
      }))}</span>
    </div>
    <p class="m-sec-note">${esc(t('reviews.note'))}</p>
    ${rows}
    ${snapshot.summary ? `<p class="money-note">${esc(snapshot.summary)}</p>` : ''}
    <div class="callout${sample.needsDowngrade ? ' callout--warn' : ''}">
      ${t('reviews.rule', {
        min: sample.min,
        checked: sample.checked,
        need: sample.needsDowngrade ? t('reviews.needYes') : t('reviews.needNo'),
        state: sample.needsDowngrade
          ? (sample.applied ? t('reviews.applied') : t('reviews.notApplied'))
          : (sample.sampleSufficient ? t('reviews.sufficient') : t('reviews.unknownState')),
      })}
    </div>
  </section>`;
}

/* --- 08 과금·광고 --- */
function sectionMoney(view) {
  const money = view.item.monetization;
  if (!money) return '';
  if (engine.isMediaDomain(view.item.domain)) return sectionMediaMoney(view, money);
  const ads = money.ads || {};
  const iap = money.iap || {};
  const range = iap.price_range || {};
  const minText = engine.moneyText(range.min);
  const maxText = engine.moneyText(range.max);
  const tags = (list) => (list || []).map((type) => `<span class="pill">${esc(engine.AD_TYPE_LABEL[type] || type)}</span>`).join('');
  return `
  <section class="m-sec">
    <div class="m-sec-head"><span class="sec-num">08</span><h3>${esc(t('modal.sec8'))}</h3>
      <span class="pill ${iap.random_items === 'yes' ? 'pill--bad' : ''}">${esc(t('money.randomBadge', { v: engine.TRI_LABEL[iap.random_items] || t('modal.na') }))}</span>
      <span class="pill">${esc(t('money.iapBadge', { v: engine.TRI_LABEL[iap.present] || t('modal.na') }))}</span>
    </div>
    <p class="m-sec-note">${esc(t('money.note'))}</p>
    <div class="money-grid">
      <article class="money-card"><h4>${esc(t('money.adsExposure'))}</h4><div class="money-value">${esc(engine.EXPOSURE_LABEL[ads.in_app_exposure] || ads.in_app_exposure || t('modal.na'))}</div><div class="money-tags">${tags(ads.ad_types)}</div><p class="money-note">${esc(t('money.adsStore', { v: ads.store_declares_ads === true ? t('modal.yes') : ads.store_declares_ads === false ? t('modal.no') : t('modal.na') }))}</p></article>
      <article class="money-card"><h4>${esc(t('money.inflow'))}</h4><div class="money-value">${esc(engine.HONESTY_LABEL[ads.inflow_ad?.honesty] || t('money.notAssessed'))}</div><div class="money-tags"><span class="pill">${esc(t('money.inflowExists', { v: engine.TRI_LABEL[ads.inflow_ad?.present] || t('money.notAssessed') }))}</span><span class="pill">${esc(t('money.inflowGrade', { grade: engine.gradeWeakest(ads.inflow_ad?.evidence_grade || 'unknown') }))}</span></div><p class="money-note">${esc(ads.inflow_ad?.note || t('money.noRecord'))}</p></article>
      <article class="money-card"><h4>${esc(t('money.random'))}</h4><div class="money-value">${esc(engine.TRI_LABEL[iap.random_items] || t('modal.na'))}</div><div class="money-tags"><span class="pill">${esc(t('money.iapExists', { v: engine.TRI_LABEL[iap.present] || t('modal.na') }))}</span><span class="pill">${esc(t('money.inflowGrade', { grade: engine.gradeWeakest(iap.evidence_grade || 'unknown') }))}</span></div><p class="money-note">${esc(t('money.randomNote'))}</p></article>
      <article class="money-card"><h4>${esc(t('money.price'))}</h4><div class="money-value">${minText || maxText ? esc(t('money.priceRange', { min: minText || '?', max: maxText || '?' })) : (iap.present === 'yes' ? esc(t('money.priceUnknown')) : esc(t('money.noIap')))}</div><div class="money-tags"><span class="pill">${esc(t('money.firstPrompt', { v: engine.PROMPT_LABEL[iap.first_purchase_prompt] || t('modal.na') }))}</span><span class="pill ${iap.p2w === 'yes' ? 'pill--bad' : ''}">${esc(t('money.p2w', { v: engine.TRI_LABEL[iap.p2w] || t('modal.na') }))}</span><span class="pill ${iap.required_to_progress === 'yes' ? 'pill--bad' : ''}">${esc(t('money.required', { v: engine.TRI_LABEL[iap.required_to_progress] || t('modal.na') }))}</span><span class="pill">${esc(t('money.inflowGrade', { grade: engine.gradeWeakest(range.evidence_grade || 'unknown') }))}</span></div><p class="money-note">${esc(range.note || t('money.priceNoteNone'))}</p></article>
    </div>
    ${impactBlockHtml(view)}
    <dl class="kv"><dt>${esc(t('money.subscription'))}</dt><dd>${esc(engine.TRI_LABEL[money.subscription?.present] || t('modal.na'))} · ${esc(money.subscription?.display || '—')}</dd><dt>${esc(t('money.summary'))}</dt><dd>${esc(money.summary || '—')}</dd></dl>
  </section>`;
}

/* --- 08-1 감상 경로·비용(미디어) — 소프트웨어 '과금·광고' 섹션 대신 --- */
function sectionMediaMoney(view, money) {
  const ads = money.ads || {};
  const iap = money.iap || {};
  const routes = (view.item.platforms || []).map((p) => engine.PLATFORM_LABEL[p] || p).filter(Boolean);
  return `
  <section class="m-sec">
    <div class="m-sec-head"><span class="sec-num">08</span><h3>${esc(t('media.moneyTitle'))}</h3>
      <span class="pill pill--promise">${esc(t('promise.media.chip'))}</span>
    </div>
    <p class="m-sec-note">${esc(t('media.moneyNote'))}</p>
    <dl class="kv">
      <dt>${esc(t('media.moneyRoutes'))}</dt><dd>${routes.length ? esc(routes.join(' · ')) : esc(t('media.condUnknown'))}</dd>
      <dt>${esc(t('media.moneySub'))}</dt><dd>${esc(money.subscription?.display || (money.subscription?.present === 'yes' ? t('media.condYes') : t('media.condUnknown')))}</dd>
      <dt>${esc(t('media.moneyUnit'))}</dt><dd>${esc(engine.TRI_LABEL[iap.present] || t('modal.na'))}</dd>
      <dt>${esc(t('media.moneyAds'))}</dt><dd>${esc(engine.EXPOSURE_LABEL[ads.in_app_exposure] || ads.in_app_exposure || t('modal.na'))}</dd>
    </dl>
    ${money.summary ? `<p class="money-note">${esc(money.summary)}</p>` : ''}
  </section>`;
}

/* --- 08-2 확률형·P2W 강도 --- */
function impactBlockHtml(view) {
  const checks = view.recordEval.filterChecks.filter((check) => check.impactKey);
  const free = view.item.monetization?.free_play;
  if (!checks.length) return '';
  // v3.59 — 미검수 항목에는 강도 판정(impact)을 부여하지 않는다(사실은 02·08에 그대로 있다).
  if (view.pending) return `<p class="money-note">${esc(t('pending.filtersNote'))}</p>`;
  const tone = (check) =>
    check.status === 'pass' ? 'ok' : check.status === 'fail' ? (check.impact === 'optional' ? 'sea' : 'bad') : 'muted';
  return `
    <div class="impact-block">
      <p class="mini-label" style="margin:14px 0 6px">${esc(t('money.impactTitle'))}</p>
      <div class="tag-cloud">
        ${checks
          .map(
            (check) =>
              `<span class="pill pill--${tone(check)}" title="${esc(check.note)}">${esc(check.label)} · ${esc(
                engine.IMPACT_META[check.impact]?.label || check.impact || '—',
              )}</span>`,
          )
          .join('')}
      </div>
      ${
        free
          ? `<p class="money-note">${t('money.freePlay', {
              v: esc(L.freePlay(free.value) || free.value),
              grade: esc(engine.gradeWeakest(free.evidence_grade || 'unknown')),
              note: esc(free.note || ''),
            })}</p>`
          : `<p class="money-note">${esc(t('money.freePlayNone'))}</p>`
      }
      <p class="money-note">${t('money.impactNote')}</p>
    </div>`;
}

/* --- 09 업데이트 --- */
function sectionUpdates(view) {
  const profile = view.item.update_profile;
  if (!profile) return '';
  const meta = engine.MAINTENANCE_META[profile.maintenance_quality] || engine.MAINTENANCE_META.unknown;
  const lifeKey = view.item.maintenance_status;
  const life = engine.MAINTENANCE_STATUS_META[lifeKey] || null;
  const compat = view.item.flags?.compat_risk;
  const rows = (profile.entries || [])
    .map(
      (entry) => `
      <tr>
        <td class="num">${esc(entry.date || t('updates.dateUnknown'))}</td>
        <td><span class="pill">${esc(engine.UPDATE_TYPE_LABEL[entry.type] || entry.type)}</span></td>
        <td>${esc(engine.PLATFORM_LABEL[entry.platform] || entry.platform || '—')}</td>
        <td>${esc(engine.PROMISE_LABEL[entry.promise_status] || '—')}</td>
        <td>${esc(engine.gradeWeakest(entry.evidence_grade || 'unknown'))}</td>
        <td class="flag-note">${esc(entry.note || '')}</td>
      </tr>`,
    )
    .join('');
  const risky = profile.maintenance_quality === 'risky_terms' && view.worstGap <= -5;
  return `
  <section class="m-sec">
    <div class="m-sec-head"><span class="sec-num">09</span><h3>${esc(t('modal.sec9'))}</h3>
      ${life ? `<span class="pill pill--${life.tone}">${esc(t('updates.lifeStage', { label: life.label }))}</span>` : ''}
      <span class="pill pill--${meta.tone}">${esc(meta.label)}</span>
      <span class="pill">${esc(t('updates.cadence', { v: engine.CADENCE_LABEL[profile.cadence] || profile.cadence }))}</span>
      <span class="pill">${esc(t('updates.latest', { date: profile.latest_update || t('modal.na'), platform: profile.latest_update_platform ? ` · ${engine.PLATFORM_LABEL[profile.latest_update_platform] || profile.latest_update_platform}` : '' }))}</span>
    </div>
    <p class="m-sec-note">${t('updates.note', { desc: esc(meta.desc) })}</p>
    ${life && lifeKey !== 'active' ? `<div class="callout">${t('updates.lifeCallout', {
      label: esc(life.label),
      note: esc(view.item.maintenance_note || life.desc),
      extra: lifeKey === 'feature_complete' ? t('updates.lifeExtra') : '',
    })}</div>` : ''}
    ${risky ? `<div class="callout callout--bad">${t('updates.risky')}</div>` : ''}
    ${compat ? `<p class="money-note">${t('updates.compat', { v: esc(engine.TRI_LABEL[compat.value] || compat.value), note: esc(compat.note || t('updates.noCompatNote')) })}</p>` : ''}
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>${esc(t('updates.date'))}</th><th>${esc(t('updates.type'))}</th><th>${esc(t('updates.platform'))}</th><th>${esc(t('updates.promise'))}</th><th>${esc(t('updates.evidence'))}</th><th>${esc(t('updates.memo'))}</th></tr></thead>
        <tbody>${rows || `<tr><td colspan="6" class="muted">${esc(t('updates.noUpdates'))}</td></tr>`}</tbody>
      </table>
    </div>
    <p class="money-note">${esc(profile.assessment || '')}</p>
  </section>`;
}

/* --- 10 근거·출처 --- */
function sectionEvidence(view) {
  const item = view.item;
  const sources = (item.sources || [])
    .map((source) => {
      const url = safeUrl(source.url);
      const grade = engine.gradeWeakest(source.grade);
      return `
      <div class="source">
        <span class="source-grade source-grade--${esc(grade)}">${esc(grade)}</span>
        <div>
          <div class="source-title">${esc(source.title)}</div>
          <div class="source-note">${esc(source.note || '')}</div>
          <div class="source-meta">${esc(source.type)} · ${esc(t('evidence.access', { date: source.accessed_at }))} · ${esc(source.id)}</div>
        </div>
        ${url ? `<a class="source-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(t('evidence.open'))}</a>` : `<span class="source-link muted">${esc(t('evidence.noLink'))}</span>`}
      </div>`;
    })
    .join('');
  const flags = Object.entries(item.flags || {})
    .map(([key, node]) => {
      const isExport = key === 'data_export';
      const value = isExport ? L.export(node.value) || node.value : engine.TRI_LABEL[node.value] || node.value;
      const tone = isExport ? 'unknown' : node.value === 'yes' ? 'yes' : node.value === 'no' ? 'no' : 'unknown';
      return `
      <tr>
        <td class="flag-name">${esc(key)}</td>
        <td>${esc(L.flag(key))}</td>
        <td><span class="flag-value flag-value--${tone}">${esc(value)}</span></td>
        <td>${esc(engine.gradeWeakest(node.evidence_grade || 'unknown'))}</td>
        <td>${esc(L.verification(node.verification) || '—')}</td>
        <td class="flag-note">${esc(node.note || '')}</td>
      </tr>`;
    })
    .join('');
  const quality = item.data_quality || {};
  const conflicts = (quality.conflicts || [])
    .map(
      (conflict) =>
        `<li><b>${esc(conflict.field)}</b> — ${esc((conflict.values || []).join(' vs '))}<br><span class="muted">${esc(t('evidence.resolution', { v: conflict.resolution }))}</span></li>`,
    )
    .join('');
  return `
  <section class="m-sec">
    <div class="m-sec-head"><span class="sec-num">10</span><h3>${esc(t('modal.sec10'))}</h3>
      <span class="pill pill--beam">${esc(t('evidence.grade', { grade: engine.gradeWeakest(quality.overall_grade || 'unknown') }))}</span>
      <span class="pill">${esc(t('evidence.method', { v: L.method(item.method) || item.method || '—' }))}</span>
    </div>
    <p class="m-sec-note">${esc(t('evidence.note'))}</p>
    <div class="sources">${sources}</div>
    ${(quality.unverified || []).length ? `<div class="callout"><b>${esc(t('evidence.unverified'))}</b><ul class="list list--muted" style="margin-top:6px">${quality.unverified
      .map((u) => `<li>${esc(u)}</li>`)
      .join('')}</ul></div>` : ''}
    ${conflicts ? `<div class="callout callout--warn"><b>${esc(t('evidence.conflicts'))}</b><ul class="list" style="margin-top:6px">${conflicts}</ul></div>` : ''}
    ${quality.limitations ? `<p class="money-note">${esc(t('evidence.limitations', { v: quality.limitations }))}</p>` : ''}
    <details class="calc-block">
      <summary class="calc-summary">${esc(t('evidence.flags', { n: Object.keys(item.flags || {}).length }))}</summary>
      <div class="table-wrap" style="margin-top:8px">
        <table class="data flag-table">
          <thead><tr><th>${esc(t('evidence.key'))}</th><th>${esc(t('evidence.item'))}</th><th>${esc(t('evidence.value'))}</th><th>${esc(t('evidence.grade'))}</th><th>${esc(t('evidence.verification'))}</th><th>${esc(t('updates.memo'))}</th></tr></thead>
          <tbody>${flags}</tbody>
        </table>
      </div>
    </details>
  </section>`;
}

/* ------------------------------------------------------------ 미세조정 드로어 */

/**
 * 도메인별 필터 표시 이름(v0.4.2) — catalog.json 의 domains[].filter_labels 가 있으면 그 이름을 쓴다.
 * 같은 9개 필터를 AI 도구에서는 '불투명 크레딧·한도 함정 제외'처럼 도메인 문법으로 부른다(스키마·엔진은 그대로).
 */
