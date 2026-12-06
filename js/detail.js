/**
 * Pharos — 작품 상세 모달.
 *
 * v3.79 — 어느 모드(등대·추천·도감·보관함)에서 열어도 화면 구조와 순서가 같다.
 *   ① 기본 정보   — 이 작품이 무엇인지: 개요 · 기본 정보 표 하나 · 특징 · 관련작 · 공식 링크
 *   ② 파로스 평가 — 추천 여부 · 점수 · 한 줄 평 · 평가 이유 · 대안 · 과금 · 업데이트 · 반응
 *   ③ 근거        — 점수 구성 · 출처 · 확인하지 못한 값 (맨 아래, 작고 조용하게)
 *
 * 이 파일은 조립만 한다. 계산은 engine.js, 문구는 i18n.js, 상태는 state.js.
 */

import * as engine from './engine.js';
import { t, labeled } from './i18n.js';
import { $, L, RULE_INDEX, contract, criteriaVersion, esc, iconHtml, num, pct, recordById, safeUrl, settings, state } from './state.js';
import { computeViews, maintenanceChip, reviewTierChip, ring } from './catalog.js';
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

  state.lastFocus = document.activeElement;
  $('modalIcon').hidden = false;
  $('modalIcon').innerHTML = iconHtml(item, 'detail');
  $('modalTitle').textContent = item.name;
  // 머리에는 이름과 제작처만 — 평가일·조사 방식·근거 등급은 맨 아래 '근거와 출처'로 보낸다.
  $('modalDev').textContent = creatorOf(item);
  $('modalChips').innerHTML = [
    `<span class="chip chip--cat">${esc(state.cat.domainLabel(item.domain))} · ${esc(state.cat.categoryLabel(item.category))}</span>`,
    maintenanceChip(item),
  ].join('');
  // v3.80 — 제목 아래 판정 칩 한 줄(정적 /item/ 페이지와 같은 순서). 기본 정보의 첫 화면에
  //   점수·출시·개발·검수가 이미 있으므로 여기서는 '답'만 먼저 보여 준다.
  $('modalVerdict').innerHTML = detailVerdictChips(item, view, verdictMeta);

  const bookmarked = state.bookmarks.includes(item.id);
  const saveLabel = bookmarked ? t('modal.unsave', { name: item.name }) : t('modal.save', { name: item.name });
  $('modalActions').innerHTML = `
    <button type="button" class="ghost-btn" data-copy-link title="${esc(t('modal.copyLinkTitle'))}">${esc(t('modal.copyLink'))}</button>
    <button type="button" class="ghost-btn" data-share="${esc(item.id)}">${esc(t('modal.share'))}</button>
    <a class="ghost-btn" href="${correctionUrl(item)}" target="_blank" rel="noopener noreferrer">${esc(t('modal.correction'))}</a>
    <button type="button" class="icon-btn ${bookmarked ? 'is-on' : ''}" data-bookmark="${esc(item.id)}" aria-pressed="${bookmarked}" title="${esc(saveLabel)}" aria-label="${esc(saveLabel)}">${icon(bookmarked ? 'bookmark-check' : 'bookmark')}</button>
    <button type="button" class="icon-btn" id="modalClose" aria-label="${esc(t('modal.detailClose'))}">${icon('x')}</button>`;

  // v3.79 — 모드와 상관없이 언제나 같은 순서: 기본 정보 → 파로스 평가 → 근거.
  const sections = [
    sectionProfile(view),
    sectionVerdict(view, verdictMeta),
    sectionReasons(view),
    sectionAlternatives(view),
    sectionMoney(view),
    sectionTiers(view),
    sectionUpdates(view),
    sectionReviews(view),
    sectionEvidence(view),
  ];
  $('modalBody').innerHTML = [
    view.pending ? `<div class="callout callout--pending" role="note">${t('reviewTier.notice')}</div>` : '',
    ...sections,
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

/** 머리 판정 칩 — 판정 · 파로스 점수 · 요금제 · 출시 · 개발 · 검수. 값이 없으면 그 칩만 뺀다. */
function detailVerdictChips(item, view, verdictMeta) {
  const score = view.recordEval?.score;
  const tier = view.recordTier;
  const chips = [
    `<span class="chip chip--verdict chip--verdict--${esc(verdictMeta.tone)}">${verdictMeta.emoji} ${esc(verdictMeta.label)}</span>`,
  ];
  if (typeof score === 'number') {
    chips.push(`<span class="chip chip--mono">${score.toFixed(1)}<span class="chip-dim">/100</span></span>`);
  }
  if (tier?.label) chips.push(`<span class="chip">${esc(tier.label)}</span>`);
  if (item.release_date) {
    chips.push(`<span class="chip chip--mono">${esc(item.release_date)}<span class="chip-dim"> ${esc(t('detail.chip.release'))}</span></span>`);
  }
  const dev = String(item.developer || '').trim();
  if (dev) chips.push(`<span class="chip">${esc(dev.length > 28 ? `${dev.slice(0, 27)}…` : dev)}</span>`);
  chips.push(`<span class="chip">${esc(t(item.review_tier === 'verified' ? 'detail.chip.reviewed' : 'detail.chip.auto'))}</span>`);
  return chips.join('');
}

function correctionUrl(item) {
  // v3.69 — GitHub 이슈 작성 페이지 대신 구글 폼. 유형과 `작품 이름 · ID` 를 미리 채운다.
  return correctionFormUrl(item);
}

/* ------------------------------------------------------------ 공통 조각 */

const isMedia = (item) => engine.isMediaDomain(item?.domain);

/** 개발사·퍼블리셔가 같은 문자열이면 한 번만 적는다("Coupang Corp. · Coupang Corp." 방지). */
function creatorOf(item) {
  return [...new Set([item.developer, item.publisher].map((v) => String(v || '').trim()).filter(Boolean))].join(' · ');
}

/* 기본 정보 표에 이미 들어 있는 항목을 알아보는 표식 — 같은 사실을 두 번 적지 않는다. */
const FACT_MATCH = {
  creator: /제작|개발|퍼블리셔|스튜디오|작가|감독|원작|developer|publisher|creator|studio|director|author|original/i,
  release: /출시|공개|개봉|방영|출판|연재|발매|release|premiere|aired|publish|serial/i,
  genres: /장르|genre/i,
  platforms: /플랫폼|감상 경로|지원 os|platform|where to (watch|read)/i,
  price: /가격|요금|과금|비용|price|cost|pricing/i,
  completion: /완결|연재 상태|completion/i,
  access: /감상 조건|access/i,
  update: /업데이트|update/i,
  rating: /평가|평점|별점|rating|review/i,
};

/** 누적 공개 평점 한 줄 — 표본이 가장 큰 플랫폼 하나만. 없으면 빈 문자열. */
function publicRatingText(item) {
  const rows = (item.review_snapshot?.platforms || [])
    .filter((row) => row.cumulative && (row.cumulative.count || 0) > 0 && row.cumulative.value != null)
    .sort((a, b) => (b.cumulative.count || 0) - (a.cumulative.count || 0));
  if (!rows.length) return '';
  const row = rows[0];
  const metric = row.cumulative;
  const value =
    metric.scale === 'percent'
      ? `${metric.value}% ${t('profile.positive')}`
      : metric.scale === 'stars5'
        ? `★ ${Number(metric.value).toFixed(1)}`
        : `${metric.value}/100`;
  return `${engine.PLATFORM_LABEL[row.platform] || row.platform} ${value} · ${t('reviews.count', { n: num(metric.count) })}`;
}

/** 미디어 감상 조건 — 확인된 것만 적는다(둘 다 미확인이면 줄 자체를 두지 않는다). */
function accessText(item) {
  const value = (key) => item.flags?.[key]?.value;
  const bits = [];
  if (value('subscription_required') === 'yes') bits.push(t('profile.subYes'));
  else if (value('subscription_required') === 'no') bits.push(t('profile.subNo'));
  if (value('account_required') === 'yes') bits.push(t('profile.accYes'));
  else if (value('account_required') === 'no') bits.push(t('profile.accNo'));
  return bits.join(' · ');
}

/* ------------------------------------------------------------ ① 기본 정보 */

/**
 * 이 작품이 무엇인지 한 표로 끝낸다.
 * 사전(encyclopedia)의 핵심 제원이 있으면 그것을 먼저 쓰고, 비어 있는 항목만
 * 수집된 사실(개발사·출시·장르·플랫폼·가격·업데이트·평점)로 채운다.
 * 예전 02 '사실(Fact)' 표가 같은 값을 두 번 보여 주던 것을 여기로 합쳤다.
 */
function sectionProfile(view) {
  const item = view.item;
  const enc = item.encyclopedia || {};
  const media = isMedia(item);
  const summary = String(enc.summary || item.one_liner || '').trim();
  const highs = enc.highlights || [];
  const related = (enc.related || []).filter((row) => recordById(row.id));
  const links = (enc.official_links || []).filter((row) => safeUrl(row.url));

  const rows = (enc.key_facts || [])
    .filter((row) => row && row.key && row.value != null && String(row.value).trim())
    .map((row) => ({ key: String(row.key), value: String(row.value), note: row.note ? String(row.note) : '' }));
  const known = rows.slice();
  const has = (concept) => known.some((row) => FACT_MATCH[concept].test(row.key));
  const add = (concept, key, value, note = '') => {
    const text = String(value || '').trim();
    if (!text || has(concept)) return;
    rows.push({ key, value: text, note });
  };

  add('creator', t(media ? 'enc.field.creator' : 'enc.field.developer'), creatorOf(item));
  add('release', t('enc.field.release'), item.release_date);
  add('genres', t('enc.field.genres'), (item.genres || []).join(' · '));
  add(
    'platforms',
    t(media ? 'media.critRoutes' : 'enc.field.platforms'),
    (item.platforms || []).map((p) => engine.PLATFORM_LABEL[p] || p).join(' · '),
  );
  add('price', t('enc.field.price'), view.recordTier?.price?.display || '', view.tierEvals.length > 1 ? t('profile.priceNote') : '');
  if (media) {
    add('completion', t('media.critCompletion'), engine.MAINTENANCE_STATUS_META[item.maintenance_status]?.label || '');
    add('access', t('media.critAccess'), accessText(item));
  } else {
    add(
      'update',
      t('facts.latestUpdate'),
      [item.update_profile?.latest_update, engine.PLATFORM_LABEL[item.update_profile?.latest_update_platform] || item.update_profile?.latest_update_platform]
        .filter(Boolean)
        .join(' · '),
    );
  }
  add('rating', t('facts.stars'), publicRatingText(item));

  const summaryHtml = summary
    ? `<div class="enc-summary">${summary
        .split(/\n+/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => `<p>${esc(line)}</p>`)
        .join('')}</div>`
    : '';
  const factsHtml = rows.length
    ? `<dl class="enc-facts">${rows
        .map(
          (row) =>
            `<div class="enc-fact"><dt>${esc(row.key)}</dt><dd>${esc(row.value)}${
              row.note ? `<span class="enc-fact-note">${esc(row.note)}</span>` : ''
            }</dd></div>`,
        )
        .join('')}</dl>`
    : '';
  const highlightsHtml = highs.length
    ? `<ul class="enc-highlights" aria-label="${esc(t('enc.highlightsLabel'))}">${highs
        .map((line) => `<li>${esc(line)}</li>`)
        .join('')}</ul>`
    : '';
  const relatedHtml = related.length
    ? `<div class="enc-block"><p class="mini-label">${esc(t('enc.relatedLabel'))}</p>
        <div class="enc-related">${related
          .map((row) => {
            const rec = recordById(row.id);
            const name = rec?.name || row.id;
            const relation = t(`enc.relation.${row.relation}`);
            // '후속작 — 멜리노에가 주인공' 처럼 관계 이름을 메모가 다시 읽지 않게 한다.
            let note = String(row.note || '');
            if (relation && note.startsWith(relation)) note = note.slice(relation.length).replace(/^\s*[—–-]\s*/, '');
            return `<button type="button" class="enc-rel" data-item="${esc(row.id)}" aria-label="${esc(t('enc.jump', { name }))}">${iconHtml(
              rec || { name },
              'small',
            )}<span class="enc-rel-body"><span class="enc-rel-name">${esc(name)}</span><span class="enc-rel-meta"><span class="enc-rel-type enc-rel-type--${esc(
              row.relation,
            )}">${esc(relation)}</span>${note ? ` · ${esc(note)}` : ''}</span></span><span class="enc-rel-arrow" aria-hidden="true">→</span></button>`;
          })
          .join('')}</div></div>`
    : '';
  const linksHtml = links.length
    ? `<div class="enc-links">${links
        .map(
          (row) =>
            `<a class="enc-link" href="${esc(safeUrl(row.url))}" target="_blank" rel="noopener noreferrer"><span>${esc(
              row.label,
            )}</span><span aria-hidden="true">↗</span></a>`,
        )
        .join('')}</div>`
    : '';

  return `
  <section class="m-sec m-sec--profile" id="secProfile">
    <div class="m-sec-head"><h3>${esc(t('enc.title'))}</h3></div>
    ${summaryHtml}
    ${factsHtml}
    ${highlightsHtml}
    ${relatedHtml}
    ${linksHtml}
  </section>`;
}

/* ------------------------------------------------------------ ② 파로스 평가 */

function sectionVerdict(view, verdictMeta) {
  const e = view.recordEval;
  const pending = view.pending;
  const signals = e.axisStates
    .filter((axis) => axis.weight > 0 || pending)
    .map(
      (axis) =>
        `<span class="sig-pill sig-pill--${pending ? 'pending' : esc(axis.signal)}"${pending ? ` title="${esc(t('pending.axisNote'))}"` : ''}>${
          pending ? '' : `${esc(engine.SIGNAL_META[axis.signal]?.emoji || '')} `
        }${esc(axis.label)} <b>${axis.score ?? '—'}</b></span>`,
    )
    .join('');
  const heroStatus = pending
    ? `<span class="hero-verdict hero-verdict--pending" title="${esc(engine.PENDING_META.title)}">${esc(t('pending.short'))}</span>`
    : `<span class="hero-verdict hero-verdict--${verdictMeta.tone}">${verdictMeta.emoji} ${verdictMeta.label}</span>`;
  const heroOneLiner = pending
    ? view.item.one_liner || view.recordTier?.one_liner || ''
    : view.recordTier?.one_liner || view.item.verdict?.one_liner || view.item.one_liner;

  return `
  <section class="m-sec m-sec--eval" id="secVerdict">
    <div class="m-sec-head"><h3>${esc(t('modal.sec1'))}</h3>
      ${view.tierEvals.length > 1 && view.recordTier?.label ? `<span class="pill pill--beam">${esc(view.recordTier.label)}</span>` : ''}
      ${view.cheapest && view.cheapest.tier_id !== view.recordTier?.tier_id ? `<span class="pill pill--sea">${esc(t('verdict.cheapest', { tier: view.cheapest.label }))}</span>` : ''}
      ${pending ? `<span class="pill pill--pending" title="${esc(engine.PENDING_META.title)}">${esc(t('pending.badge'))}</span>` : ''}
    </div>
    <div class="verdict-hero verdict-hero--${pending ? 'pending' : verdictMeta.tone}">
      <div class="hero-score">
        <div class="score">${ring(e.score ?? 0)}
          <div class="score-inner"><span class="score-num">${e.score != null ? e.score.toFixed(1) : '—'}</span><span class="score-cap">${esc(
            t(pending ? 'pending.scoreLabel' : 'card.weighted'),
          )}</span></div>
        </div>
        ${heroStatus}
      </div>
      <div class="hero-body">
        <p class="hero-oneliner">${esc(heroOneLiner)}</p>
        <div class="hero-signals">${signals}</div>
      </div>
    </div>
    ${view.fresh.stale
      ? `<div class="callout callout--warn">${t('verdict.staleCallout', {
          date: esc(view.fresh.assessedAt),
          days: view.fresh.elapsed,
          limit: view.fresh.limit,
        })}</div>`
      : ''}
  </section>`;
}

/* 점수 계산·규칙 메모(사용자용 조건이 아니라 계산 근거) — 맨 아래 '근거와 출처'로 보낸다. */
const CALC_NOTE = /판정 규칙 사유|표본 가중 평균|규모 보정|score\s*=/;

function metaCalcNotes(item) {
  return (item.verdict?.condition_notes || []).filter((note) => CALC_NOTE.test(String(note)));
}

/* --- 평가 이유 --- */
function sectionReasons(view) {
  const item = view.item;
  const isPendingItem = view.pending;
  const reasons = isPendingItem
    ? (item.verdict?.reasons || []).filter((row) => !/^(추천|조건부|거름)\s*—/.test(String(row)))
    : item.verdict?.reasons || [];
  const conditions = (item.verdict?.condition_notes || []).filter((note) => !CALC_NOTE.test(String(note)));
  const ai = item.axes?.ai_review;
  const tags = (item.taste_tags || []).map((tag) => L.tag(tag)).filter(Boolean);
  // AI 검토 요약이 판정 이유와 거의 같은 문장이면 카드를 한 번만 보여 준다(같은 말을 두 번 읽히지 않는다).
  const aiText = String(ai?.summary || '').trim();
  const normalize = (text) => String(text || '').replace(/^[^:：]{0,20}[:：]\s*/, '').trim();
  const aiCore = normalize(aiText).slice(0, 20);
  const aiRepeats = aiCore.length >= 12 && reasons.some((row) => normalize(row).includes(aiCore));
  return `
  <section class="m-sec" id="secReasons">
    <div class="m-sec-head"><h3>${esc(t('modal.sec3'))}</h3></div>
    <div class="opinion-grid">
      <article class="opinion-card">
        <h4>${esc(t(isPendingItem ? 'pending.reasonsTitle' : 'opinion.reasons'))}</h4>
        ${
          reasons.length
            ? `<ul class="list">${reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>`
            : `<p class="muted">${esc(t('opinion.noReasons'))}</p>`
        }
        ${
          conditions.length
            ? `<div class="callout callout--warn"><b>${esc(t('opinion.conditions'))}</b><ul class="list list--muted">${conditions
                .map((n) => `<li>${esc(n)}</li>`)
                .join('')}</ul></div>`
            : ''
        }
      </article>
      ${aiRepeats ? '' : `<article class="opinion-card">
        <h4>${esc(t('opinion.aiSummary'))}</h4>
        <p class="axis-summary">${esc(aiText || t('opinion.noAi'))}</p>
      </article>`}
      <article class="opinion-card">
        <h4>${esc(t('opinion.fit'))}</h4>
        <p class="axis-summary">${
          tags.length ? esc(t('opinion.fitLine', { tags: tags.join(' · ') })) : esc(t('opinion.noTags'))
        }</p>
        ${view.recordEval.reds ? `<p class="source-meta">${esc(t('opinion.redNote', { n: view.recordEval.reds }))}</p>` : ''}
      </article>
    </div>
  </section>`;
}

/* --- 대안 --- */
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
  // v3.59 — 미검수 항목에는 판정이 없으므로 '대안'을 권하지 않는다(검수 후 조건부·거름이면 다시 보인다).
  if (view.pending) return '';
  const pool = state.store.get(state.route.arena) || [];
  const alts = engine.alternatives(item, pool, settings()).slice(0, 3);
  if (!alts.length) return '';
  const title = isMedia(item) ? t('modal.sec6b') : t('modal.sec6a');
  return `
  <section class="m-sec" id="secAlternatives">
    <div class="m-sec-head"><h3>${esc(title)}</h3></div>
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

/* --- 과금과 광고 (앱·게임·AI) --- */
function sectionMoney(view) {
  const money = view.item.monetization;
  if (!money || isMedia(view.item)) return '';
  const ads = money.ads || {};
  const iap = money.iap || {};
  const range = iap.price_range || {};
  const subscription = money.subscription || {};
  const known = (value) => value != null && value !== 'unknown' && value !== 'not_assessed' && value !== '';
  // v3.80 — '존재 아니오'처럼 어색하게 읽히던 라벨을 '유입 광고 없음' 같은 문장으로.
  const presentWord = (value) =>
    value === 'yes' ? t('money.presentYes') : value === 'no' ? t('money.presentNo') : engine.TRI_LABEL[value] || t('modal.na');
  const minText = engine.moneyText(range.min);
  const maxText = engine.moneyText(range.max);
  const cards = [];

  // 확인된 값만 카드로 세운다 — '미확인' 카드 네 장으로 화면을 채우지 않는다.
  const adTypes = (ads.ad_types || []).filter((type) => type && type !== 'unknown' && type !== 'none');
  if (known(ads.in_app_exposure)) {
    cards.push(`<article class="money-card"><h4>${esc(t('money.adsExposure'))}</h4><div class="money-value">${esc(
      engine.EXPOSURE_LABEL[ads.in_app_exposure] || ads.in_app_exposure,
    )}</div>${adTypes.length ? `<div class="money-tags">${adTypes.map((type) => `<span class="pill">${esc(engine.AD_TYPE_LABEL[type] || type)}</span>`).join('')}</div>` : ''}</article>`);
  }
  if (known(ads.inflow_ad?.present) || known(ads.inflow_ad?.honesty)) {
    cards.push(`<article class="money-card"><h4>${esc(t('money.inflow'))}</h4><div class="money-value">${esc(
      engine.HONESTY_LABEL[ads.inflow_ad?.honesty] || t('money.notAssessed'),
    )}</div>${known(ads.inflow_ad?.present) ? `<div class="money-tags"><span class="pill">${esc(
      t('money.inflowExists', { v: presentWord(ads.inflow_ad?.present) }),
    )}</span></div>` : ''}${ads.inflow_ad?.note ? `<p class="money-note">${esc(ads.inflow_ad.note)}</p>` : ''}</article>`);
  }
  if (known(iap.random_items) || known(iap.present)) {
    cards.push(`<article class="money-card"><h4>${esc(t('money.random'))}</h4><div class="money-value">${esc(
      engine.TRI_LABEL[iap.random_items] || t('modal.na'),
    )}</div><div class="money-tags"><span class="pill">${esc(
      t('money.iapExists', { v: presentWord(iap.present) }),
    )}</span></div>${iap.random_items === 'yes' ? `<p class="money-note">${esc(t('money.randomNote'))}</p>` : ''}</article>`);
  }
  if (minText || maxText || known(iap.present)) {
    const value = minText || maxText
      ? t('money.priceRange', { min: minText || '?', max: maxText || '?' })
      : iap.present === 'no'
        ? t('money.noIap')
        : iap.present === 'yes'
          ? t('money.priceUnknown')
          : t('modal.na');
    cards.push(`<article class="money-card"><h4>${esc(t('money.price'))}</h4><div class="money-value">${esc(value)}</div>${
      known(iap.p2w) || known(iap.required_to_progress)
        ? `<div class="money-tags">${known(iap.p2w) ? `<span class="pill ${iap.p2w === 'yes' ? 'pill--bad' : ''}">${esc(t('money.p2w', { v: presentWord(iap.p2w) }))}</span>` : ''}${
            known(iap.required_to_progress)
              ? `<span class="pill ${iap.required_to_progress === 'yes' ? 'pill--bad' : ''}">${esc(t('money.required', { v: presentWord(iap.required_to_progress) }))}</span>`
              : ''
          }</div>`
        : ''
    }${range.note ? `<p class="money-note">${esc(range.note)}</p>` : ''}</article>`);
  }

  const rows = [
    known(subscription.present)
      ? [t('money.subscription'), `${engine.TRI_LABEL[subscription.present] || ''}${subscription.display ? ` · ${subscription.display}` : ''}`]
      : null,
    known(money.free_play?.value) ? [t('money.freePlayLabel'), L.freePlay(money.free_play.value) || String(money.free_play.value)] : null,
    money.summary ? [t('money.summary'), money.summary] : null,
  ].filter(Boolean);

  if (!cards.length && !rows.length && !impactBlockHtml(view)) return '';
  return `
  <section class="m-sec" id="secMoney">
    <div class="m-sec-head"><h3>${esc(t('modal.sec8'))}</h3></div>
    ${cards.length ? `<div class="money-grid">${cards.join('')}</div>` : ''}
    ${impactBlockHtml(view)}
    ${
      rows.length
        ? `<dl class="kv">${rows.map(([key, value]) => `<dt>${esc(key)}</dt><dd>${esc(value)}</dd>`).join('')}</dl>`
        : ''
    }
  </section>`;
}

/** 확률형·P2W 강도 — 실제로 과금 상품이 있는 작품에서만(없으면 카드가 이미 '아니오'로 말한다). */
function impactBlockHtml(view) {
  const checks = view.recordEval.filterChecks.filter((check) => check.impactKey && check.impact && check.impact !== 'none');
  if (!checks.length || view.pending) return '';
  const tone = (check) =>
    check.status === 'pass' ? 'ok' : check.status === 'fail' ? (check.impact === 'optional' ? 'sea' : 'bad') : 'muted';
  return `
    <div class="impact-block">
      <p class="mini-label">${esc(t('money.impactTitle'))}</p>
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
    </div>`;
}

/* --- 요금제별 판정 (2개 이상일 때만 — 하나면 대표 요금제 판정과 같다) --- */
function sectionTiers(view) {
  if (view.tierEvals.length < 2) return '';
  const pending = view.pending;
  const mediaWork = isMedia(view.item);
  const lifeLabel = engine.MAINTENANCE_STATUS_META[view.item.maintenance_status]?.label || '—';
  const rows = view.tierEvals
    .map(({ tier, evaluation }) => {
      const meta = engine.VERDICT_META[evaluation.verdict];
      const fails = evaluation.filterChecks.filter((f) => f.status === 'fail');
      const failText = fails.length
        ? fails
            .map(
              (f) =>
                `${f.optional ? `<span class="pill pill--sea">${esc(t('filter.mark.optional'))}</span> ` : ''}${esc(f.label)} <b>${esc(
                  engine.gradeWeakest(f.grade),
                )}</b>`,
            )
            .join('<br>')
        : '<span class="muted">—</span>';
      const verdictCell = pending
        ? `<span class="pill pill--pending" title="${esc(engine.PENDING_META.title)}">${esc(t('pending.short'))}</span>`
        : `<span class="pill pill--${meta.tone}">${meta.emoji} ${meta.label}</span>`;
      const filtersCell = mediaWork ? `<span class="muted">${esc(t('media.tierFilters', { v: lifeLabel }))}</span>` : failText;
      return `
      <tr>
        <td class="tier-name">
          <div>${esc(tier.label)}${tier.tier_id === view.recordTier?.tier_id ? ` <span class="pill pill--beam">${esc(t('tiers.main'))}</span>` : ''}${
            tier.recommended_path ? ` <span class="pill pill--sea">${esc(t('tiers.cheapest'))}</span>` : ''
          }</div>
          ${(tier.limits || []).length ? `<div class="source-meta">${esc(tier.limits.join(' · '))}</div>` : ''}
        </td>
        <td>${esc(tier.price?.display || '—')}</td>
        <td>${verdictCell}</td>
        <td class="num">${evaluation.score != null ? evaluation.score.toFixed(1) : '—'}</td>
        <td>${filtersCell}</td>
      </tr>`;
    })
    .join('');

  return `
  <section class="m-sec" id="secTiers">
    <div class="m-sec-head"><h3>${esc(t(pending ? 'modal.sec4.pending' : 'modal.sec4'))}</h3></div>
    <div class="table-wrap">
      <table class="data tier-table">
        <thead><tr><th>${esc(t('tiers.name'))}</th><th>${esc(t('tiers.price'))}</th><th>${esc(t('tiers.verdict'))}</th><th>${esc(t('tiers.score'))}</th><th>${esc(mediaWork ? t('media.critTitle') : t('tiers.filters'))}</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  </section>`;
}

/* --- 업데이트 (앱·게임·AI — 미디어는 기본 정보의 완결성으로 간다) --- */
function sectionUpdates(view) {
  if (isMedia(view.item)) return '';
  const profile = view.item.update_profile;
  if (!profile) return '';
  const entries = profile.entries || [];
  const lifeKey = view.item.maintenance_status;
  const life = engine.MAINTENANCE_STATUS_META[lifeKey] || null;
  const compat = view.item.flags?.compat_risk;
  if (!entries.length && lifeKey === 'active' && !compat) return '';
  const rows = entries
    .map(
      (entry) => `
      <tr>
        <td class="num">${esc(entry.date || t('updates.dateUnknown'))}</td>
        <td><span class="pill">${esc(engine.UPDATE_TYPE_LABEL[entry.type] || entry.type)}</span></td>
        <td>${esc(engine.PLATFORM_LABEL[entry.platform] || entry.platform || '—')}</td>
        <td class="flag-note">${esc(entry.note || '')}</td>
      </tr>`,
    )
    .join('');
  const risky = profile.maintenance_quality === 'risky_terms' && view.worstGap <= -5;
  return `
  <section class="m-sec" id="secUpdates">
    <div class="m-sec-head"><h3>${esc(t('modal.sec9'))}</h3>
      ${life && lifeKey !== 'active' ? `<span class="pill pill--${life.tone}">${esc(life.label)}</span>` : ''}
      ${profile.cadence && lifeKey === 'active' ? `<span class="pill">${esc(engine.CADENCE_LABEL[profile.cadence] || profile.cadence)}</span>` : ''}
    </div>
    ${life && lifeKey !== 'active' ? `<div class="callout">${t('updates.lifeCallout', {
      label: esc(life.label),
      note: esc(view.item.maintenance_note || life.desc),
    })}</div>` : ''}
    ${risky ? `<div class="callout callout--bad">${t('updates.risky')}</div>` : ''}
    ${compat ? `<p class="money-note">${t('updates.compat', { v: esc(engine.TRI_LABEL[compat.value] || compat.value), note: esc(compat.note || t('updates.noCompatNote')) })}</p>` : ''}
    ${
      rows
        ? `<div class="table-wrap">
      <table class="data">
        <thead><tr><th>${esc(t('updates.date'))}</th><th>${esc(t('updates.type'))}</th><th>${esc(t('updates.platform'))}</th><th>${esc(t('updates.memo'))}</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`
        : ''
    }
  </section>`;
}

/* --- 사용자 반응 (누적 vs 최근 — 최근 표본이 있을 때만) --- */
function sectionReviews(view) {
  const snapshot = view.item.review_snapshot;
  if (!snapshot) return '';
  const platforms = (snapshot.platforms || []).filter(
    (row) => row.recent && (row.recent.count || 0) > 0 && row.recent.value != null,
  );
  if (!platforms.length) return '';
  const rows = platforms
    .map((platform) => {
      const { cumulative, recent, gap } = engine.reviewGap(platform);
      const gapTone = gap == null ? '' : gap <= -15 ? 'bad' : gap <= -5 ? 'warn' : gap >= 5 ? 'ok' : '';
      const metricValue = (metric) =>
        metric
          ? `${metric.value}${metric.scale === 'percent' ? '%' : metric.scale === 'stars5' ? '★' : metric.scale === 'out_of_100' ? '/100' : '/10'} <span class="muted">· ${esc(
              t('reviews.count', { n: num(metric.count) }),
            )}</span>`
          : `<span class="muted">${esc(t('reviews.none'))}</span>`;
      const gapState =
        gap == null ? '' : gap <= -15 ? t('reviews.gapDamaged') : gap <= -5 ? t('reviews.gapDown') : gap >= 5 ? t('reviews.gapUp') : t('reviews.gapStable');
      return `
      <div class="review-row">
        <div class="review-top">
          <h4>${esc(engine.PLATFORM_LABEL[platform.platform] || platform.platform)}</h4>
          ${
            gap == null
              ? ''
              : `<span class="review-gap review-gap--${gapTone}">${t('reviews.gap', { gap: `${gap > 0 ? '+' : ''}${gap.toFixed(1)}`, state: esc(gapState) })}</span>`
          }
        </div>
        <div class="review-bars">
          <div class="bar-row"><span class="bar-label">${esc(t('reviews.cumulative'))}</span><span class="bar-track"><span class="bar-fill bar-fill--cum" style="width:${Math.max(
            0,
            Math.min(100, cumulative ?? 0),
          )}%"></span></span><span class="bar-value">${metricValue(platform.cumulative)}</span></div>
          <div class="bar-row"><span class="bar-label">${esc(t('reviews.recent'))}</span><span class="bar-track"><span class="bar-fill bar-fill--recent" style="width:${Math.max(
            0,
            Math.min(100, recent ?? 0),
          )}%"></span></span><span class="bar-value">${metricValue(platform.recent)}</span></div>
        </div>
        ${platform.note ? `<p class="review-meta">${esc(platform.note)}</p>` : ''}
      </div>`;
    })
    .join('');
  return `
  <section class="m-sec" id="secReviews">
    <div class="m-sec-head"><h3>${esc(t('modal.sec7'))}</h3></div>
    ${rows}
  </section>`;
}

/* ------------------------------------------------------------ ③ 근거와 출처 */

function sectionEvidence(view) {
  const item = view.item;
  const quality = item.data_quality || {};
  const grade = engine.gradeWeakest(quality.overall_grade || 'unknown');
  const method = L.method(item.method) || item.method || '—';

  const sourceList = (item.sources || [])
    .map((source) => {
      const url = safeUrl(source.url);
      const label = `<span class="ev-source-title">${esc(source.title)}</span><span class="ev-source-meta">${esc(source.type || '')}${
        source.accessed_at ? ` · ${esc(source.accessed_at)}` : ''
      }</span>`;
      return url
        ? `<li><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a></li>`
        : `<li>${label}</li>`;
    })
    .join('');
  const unverified = (quality.unverified || []).map((row) => esc(row)).join(' · ');
  const conflicts = (quality.conflicts || [])
    .map((conflict) => `<b>${esc(conflict.field)}</b> ${esc((conflict.values || []).join(' vs '))} → ${esc(conflict.resolution)}`)
    .join(' · ');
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
        <td class="flag-note">${esc(node.note || '')}</td>
      </tr>`;
    })
    .join('');

  return `
  <section class="m-sec m-sec--evidence" id="secEvidence">
    <div class="m-sec-head"><h3>${esc(t('modal.sec10'))}</h3></div>
    <p class="ev-meta">${esc(t('evidence.metaLine', { grade, method, date: item.assessed_at || t('modal.na'), v: criteriaVersion() }))}</p>
    <details class="calc-block">
      <summary class="calc-summary">${esc(t('evidence.calcTitle'))}</summary>
      ${axisRowsHtml(view)}
      ${renderCalc(view, { inline: true })}
      ${scoreNoteHtml(item)}
      ${metaCalcNotes(item)
        .map((note) => `<p class="ev-note">${esc(note)}</p>`)
        .join('')}
    </details>
    ${arenaNotesHtml(view.item)}
    ${
      sourceList
        ? `<details class="calc-block"><summary class="calc-summary">${esc(
            t('evidence.sourcesTitle', { n: (item.sources || []).length }),
          )}</summary><ul class="ev-sources">${sourceList}</ul></details>`
        : ''
    }
    ${unverified ? `<p class="ev-note">${esc(t('evidence.unverified'))} — ${unverified}</p>` : ''}
    ${conflicts ? `<p class="ev-note">${esc(t('evidence.conflicts'))} — ${conflicts}</p>` : ''}
    ${quality.limitations ? `<p class="ev-note">${esc(t('evidence.limitations', { v: esc(quality.limitations) }))}</p>` : ''}
    ${
      flags
        ? `<details class="calc-block">
      <summary class="calc-summary">${esc(t('evidence.flags', { n: Object.keys(item.flags || {}).length }))}</summary>
      <div class="table-wrap" style="margin-top:8px">
        <table class="data flag-table">
          <thead><tr><th>${esc(t('evidence.key'))}</th><th>${esc(t('evidence.item'))}</th><th>${esc(t('evidence.value'))}</th><th>${esc(t('evidence.grade'))}</th><th>${esc(t('updates.memo'))}</th></tr></thead>
          <tbody>${flags}</tbody>
        </table>
      </div>
    </details>`
        : ''
    }
  </section>`;
}

/** 축 3개 — 점수·신호·근거 등급·설명을 한 줄씩. */
function axisRowsHtml(view) {
  const pending = view.pending;
  const rows = view.recordEval.axisStates
    .map((axis) => {
      const meta = engine.SIGNAL_META[axis.signal] || engine.SIGNAL_META.unknown;
      const tone = pending ? 'pending' : axis.signal === 'green' ? 'ok' : axis.signal === 'yellow' ? 'warn' : axis.signal === 'red' ? 'bad' : 'muted';
      return `
      <div class="ev-axis">
        <div class="ev-axis-head">
          <span class="ev-axis-name">${esc(axis.label)}</span>
          <span class="ev-axis-score">${axis.score ?? '—'}</span>
          <span class="pill pill--${tone}">${pending ? esc(t('pending.scoreLabel')) : `${meta.emoji} ${esc(meta.label)}`}</span>
          ${axis.weight > 0 ? `<span class="pill">${esc(t('evidence.weight', { v: pct(axis.weight) }))}</span>` : ''}
          <span class="pill">${esc(t('axes.evidence', { grade: engine.gradeWeakest(axis.evidenceGrade || 'unknown') }))}</span>
        </div>
        ${axis.summary || axis.note ? `<p class="ev-axis-note">${esc(axis.summary || axis.note)}</p>` : ''}
        ${(axis.sourceIds || []).length ? `<div class="tag-cloud">${sourceChips(axis.sourceIds, view.item)}</div>` : ''}
      </div>`;
    })
    .join('');
  return `<div class="ev-axes">${rows}</div>`;
}

/** v0.5.0 산정 메모 — 점수 원칙(표본 규모 검증·객관 비편향)이 어떻게 적용됐는지. */
function scoreNoteHtml(item) {
  const notes = item.score_notes || {};
  const rows = [
    ['user_rating', labeled('axis', 'user_rating', 'User Rating')],
    ['objective', labeled('axis', 'objective', 'Objective')],
    ['ai_review', labeled('axis', 'ai_review', 'AI Review')],
  ].filter(([key]) => notes[key]);
  if (!rows.length) return '';
  return `<div class="ev-score-notes"><p class="mini-label">${esc(t('axes.scoreNotes', { v: criteriaVersion() }))}</p>${rows
    .map(([key, label]) => `<p class="ev-note"><b>${esc(label)}</b> — ${esc(notes[key])}</p>`)
    .join('')}</div>`;
}

function sourceChips(ids, item) {
  const map = new Map((item.sources || []).map((s) => [s.id, s]));
  return ids
    .map((id) => {
      const source = map.get(id);
      if (!source) return `<span class="pill">${esc(id)}</span>`;
      const url = safeUrl(source.url);
      const title = source.title;
      return url
        ? `<a class="pill" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="${esc(title)}">${esc(id)} ↗</a>`
        : `<span class="pill" title="${esc(title)}">${esc(id)}</span>`;
    })
    .join('');
}

function arenaNotesHtml(item) {
  const ids = item.arenas || [];
  if (!ids.length) return '';
  const notes = item.arena_notes || {};
  const rows = ids
    .filter((id) => notes[id])
    .map((id) => `<p class="ev-note"><b>${esc(state.cat.arenaLabel(id))}</b> — ${esc(notes[id])}</p>`)
    .join('');
  if (!rows) return '';
  return `<details class="calc-block"><summary class="calc-summary">${esc(t('verdict.arenaNotes'))}</summary>${rows}</details>`;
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

function renderCalc(view, { inline = false } = {}) {
  const e = view.recordEval;
  const pending = view.pending;
  const mediaWork = isMedia(view.item);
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
  const body = `
      <div class="calc">
        <p class="mini-label" style="margin:10px 0 4px">${esc(t('verdict.calcScore'))}</p>
        ${lines || `<p class="muted">${esc(t('verdict.noScore'))}</p>`}
        <div class="calc-total"><span>Σ(w×s) = ${e.numerator.toFixed(2)} · Σw = ${e.denominator.toFixed(2)}</span><b>${e.score != null ? e.score.toFixed(2) : '—'}</b></div>
        ${
          mediaWork
            ? ''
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
             ${
               pending
                 ? `<p class="table-note">${esc(t('pending.ruleNote'))}</p>`
                 : `<p class="table-note">${t('verdict.defaultSet', {
                     set: esc((contract().default_enabled_filters || []).join(', ')),
                     result: engine.defaultBlocked(view.item, view.recordTier, contract()) ? esc(t('verdict.avoid')) : esc(t('verdict.pass')),
                     stored: esc(engine.VERDICT_META[e.storedVerdict]?.label || e.storedVerdict),
                   })}</p>`
             }`
        }
      </div>`;
  if (inline) return body;
  return `
    <details class="calc-block" ${!pending && (e.verdict === 'avoid' || e.weakFails.length) ? 'open' : ''}>
      <summary class="calc-summary">${esc(
        t('verdict.calcOpen', {
          w: pct(e.denominator),
          n: mediaWork ? 1 : e.filterChecks.filter((f) => f.enabled).length,
          mode: e.strict ? t('verdict.modeStrict') : t('verdict.modeRelaxed'),
        }),
      )}</summary>
      ${body}
    </details>`;
}
