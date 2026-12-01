// ラストステージの始まり（ジョーカーの口上）とエンディング（ユーザーの指定）。タップで送る場面（src/ui/story.ts）。
// 真のエンディング：ジョーカーがプレイヤーを認めてドアを開ける → 台（Crazy Joker）の過去を明かす（人気シリーズ → ブームの終わりと
// 会社の倒産 → 店の閉店 → 遊ぶ人を求める呪い → 呪いは「スリルが足りない」と思いこみ、仕掛け・化け物・店・ノルマを作った →
// だが足りなかったのは本気で遊んでくれるだれかだった）→ 最後の一台のうわさが広がり、閉まっていた店はレトロゲームの名所として人々に遊ばれる → 記録（プレイヤー名・かかったプレイ数・いちばん大きかった GUM）。
// 通常のエンディング（ジョーカーでないままノルマ 10 を納めた）：扉は開くが、台は古ぼけたままで話題にはならない。
// 短い場面のあと、記録と「台を完成させれば……」のヒント。スキルツリーを持って最初からやり直す。

import { music } from '../core/audio';
import type { Save } from '../core/save';
import { fmt } from '../core/util';
import { fillLine, normalLine } from '../game/clown-lines';
import { FINAL_FLOORS, FINAL_TIME } from '../game/final';
import { FINAL_TRIES, JOKER_TIER } from '../game/quota';
import { CLOWN_NAME, clownArt } from '../game/toys';
import { STORY_SCENES, machine } from './intro';
import { tag } from './kit';
import { openStory, type Beat } from './story';

const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** 記録の 1 ます（jp＝名前など和文の値） */
const cell = (k: string, v: string, i: number, jp = false): string => `<div style="--i:${i}"><dt>${k}</dt><dd${jp ? ' class="is-jp"' : ''}>${v}</dd></div>`;
const joker = `<div class="float-clown joker-form"><img src="${clownArt(4)}" alt=""></div>`;
/** ラストステージとエンディングの場面（CSS で描く） */
const SCENES: Record<string, string> = {
  ...STORY_SCENES,
  jtable: `<div class="idoor shut"><i></i></div>${machine('golden')}<i class="dust"></i>${joker}`,
  past: `<div class="cabs"><i></i><i></i><i></i></div>${machine('golden')}
    <div class="crowd kids"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><p class="sc-cap">むかし</p>`,
  empty: `<div class="cabs"><i></i><i></i><i></i></div>${machine('cursed')}<i class="dust"></i><i class="web"></i><p class="sc-cap">それから</p>`,
  later: `<i class="sky-stars"></i><div class="shopfront lit"><div class="sign"><b>G</b><b>A</b><b>M</b><b>E</b></div><div class="door open"><i></i></div></div>
    <div class="crowd"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="road"></div>`,
  record: `<i class="rays"></i>${joker}`,
  // ジョーカーに戻る場面：暗い部屋で台が目をさます（看板の切れていた R と K の管が明滅して灯る。main.css の .relit）
  revive: `<i class="rm-floor"></i><i class="rm-halo"></i>${machine('golden relit')}<i class="dust"></i>`,
  // 通常のエンディング：開いた扉と古ぼけた台（夜の路地は導入の street を暗くして使う）
  ndoor: `<div class="idoor"><i></i></div>${machine()}<i class="dust"></i>`,
};
const clownAt = (tier: number): string => `<div class="float-clown"><img src="${clownArt(tier)}" alt=""></div>`;

/**
 * ピエロがジョーカーに戻った（ギミックを買って姿が 4 になった）：タップで送る場面（ユーザーの指定）。
 * 最後の仕掛けで台が身ぶるい → 看板の切れていた管が灯る → 名乗る → 最後のショーの予告。2 回目からは SKIP を出す
 */
export function openRevival(root: HTMLElement, save: Save, done: () => void): void {
  const seen = (save.revivals ?? 0) > 0;
  save.revivals = (save.revivals ?? 0) + 1;
  const beats: Beat[] = [
    { sc: 'rtable', text: '最後の仕掛けがはまった瞬間、Crazy Joker が大きく身ぶるいした。', fx: 'clown' },
    { sc: 'revive', text: '切れていた看板の管に、光が戻っていく。――CRAZY JOKER。', fx: 'clown' },
    { sc: 'jtable', who: 'ジョーカー', text: '……長い夢を見ていた。俺はジョーカー。Crazy Joker の看板の道化だ。', fx: 'cheer' },
    { sc: 'jtable', who: 'ジョーカー', text: '……思い出したよ。おまえを閉じこめた呪いは、この台の思い出。……俺自身だったんだ。' },
    save.endless
      ? { sc: 'jtable', who: 'ジョーカー', text: 'ありがとうよ、{name}。……さあ、終わらないショーの続きだ。' }
      : { sc: 'jtable', who: 'ジョーカー', text: 'ありがとうよ、{name}。……ノルマを納めきったら、最後のショーだ。' },
  ];
  // 呪いの正体（ユーザーの指定：A 案）：ここでジョーカーが、呪いは台の思い出＝自分自身だったと気づく。
  // 1 枚目：看板の R と K がまだ切れた台と、上がる前のアルルカン
  const scenes = { ...SCENES, rtable: `<i class="rm-floor"></i><i class="rm-halo"></i>${machine()}<i class="dust"></i>${clownAt(JOKER_TIER - 1)}` };
  openStory(root, { cls: 'revival', scenes, beats, fill: (t) => fillLine(t, { name: save.name }), lastLabel: '台へ', skip: seen, done: () => done() });
}

/**
 * 最後の決断（ユーザーの指定）：ジョーカーでノルマ 10 を納めた。扉はもう開けられるが、化け物を倒さなければ台はまた呪われる。
 * 'final'（最後のショーへ）か 'leave'（扉を出る）を done に渡す
 */
export function openFinalChoice(root: HTMLElement, save: Save, done: (choice: 'final' | 'leave') => void): void {
  const beats: Beat[] = [
    { sc: 'jtable', who: 'ジョーカー', text: '……{name}。ノルマは全部納めた。扉はもう、開けられる。', fx: 'clown' },
    { sc: 'jtable', who: 'ジョーカー', text: 'だが、俺の呪いが呼んだ化け物どもを倒さなきゃ、Crazy Joker はまた呪われて、だれにも遊ばれずに朽ちていく。' },
    { sc: 'jtable', who: 'ジョーカー', text: '出ていくか、残って最後のショーに挑むか。……おまえが決めろ、相棒。' },
  ];
  openStory(root, {
    cls: 'finale', scenes: SCENES, beats, fill: (t) => fillLine(t, { name: save.name }), lastLabel: '',
    choices: [{ label: '最後のショーへ', value: 'final', go: true }, { label: '扉を出る', value: 'leave' }],
    done: (c) => done(c === 'leave' ? 'leave' : 'final'),
  });
}

/** ラストステージの始まり：ジョーカーが最後のショーを告げる */
export function openFinalIntro(root: HTMLElement, save: Save, done: () => void): void {
  const beats: Beat[] = [
    { sc: 'jtable', who: 'ジョーカー', text: '……{name}。よくぞここまで、この Crazy Joker を育ててくれた。', fx: 'clown' },
    { sc: 'jtable', who: 'ジョーカー', text: `最後のショーを始めよう。俺の呪いがスリルほしさに呼んだ化け物ども――${FINAL_FLOORS.length} 体が、順に出てくる。` },
    { sc: 'jtable', who: 'ジョーカー', text: `${FINAL_TIME} 秒で全部倒せば、扉を開けてやる。挑めるのは ${FINAL_TRIES} 回まで。ボスが替わるたびに、そのボスの掟がかかるぞ。` },
    { sc: 'jtable', who: 'ジョーカー', text: '……おまえとなら勝てる。いくぞ、相棒。' },
  ];
  openStory(root, { cls: 'finale', scenes: SCENES, beats, fill: (t) => fillLine(t, { name: save.name }), lastLabel: 'ラストステージへ', done });
}

/** 真のエンディング：扉が開き、過去が明かされ、台はまた人々に遊ばれる。最後に記録 */
export function openEnding(root: HTMLElement, save: Save, done: () => void): void {
  const offMusic = music.override('ending');
  const r = save.escapeRecord ?? { name: save.name, plays: save.quota.plays, bestGum: save.quota.bestGum };
  // 記録：数字の半券（文は置かない）。エンドレスが開いたことは札で
  const record = `<div class="ending-rec">
      <b class="er-title">ESCAPED!</b><small class="er-sub">TRUE END</small>
      <dl>${cell('NAME', esc(r.name), 0, true)}${cell('PLAYS', fmt(r.plays), 1)}${cell('BEST GUM', fmt(r.bestGum), 2)}${save.escapes > 1 ? cell('ESCAPES', `×${save.escapes}`, 3) : ''}</dl>
      <div class="er-tags">${tag('ENDLESS OPEN', 'curse', true)}</div>
    </div>`;
  const beats: Beat[] = [
    { sc: 'jtable', who: 'ジョーカー', text: '……見事だ、{name}。おまえの勝ちだ。', fx: 'clown' },
    { sc: 'jtable', who: 'ジョーカー', text: '約束どおり、扉を開けよう。', fx: 'open' },
    { sc: 'past', who: 'ジョーカー', text: 'Crazy Joker はな、昔はどこの店にもあった人気のシリーズだ。子どもも大人も、台の前に行列を作ったもんさ。' },
    { sc: 'past', who: 'ジョーカー', text: '俺はその看板の道化。台の頭で、みんなの歓声を浴びて光っていた。' },
    { sc: 'empty', who: 'ジョーカー', text: 'だがピンボールのブームは去り、作った会社もつぶれた。壊れた仕掛けは直せず外され、台は一台、また一台と消えた。' },
    { sc: 'empty', who: 'ジョーカー', text: 'この店もずいぶん前に閉まった。遊ばれないまま思い出だけが残って……気づけば、その思い出が、遊び手を呼ぶ呪いになっていた。' },
    { sc: 'empty', who: 'ジョーカー', text: '呪いは――俺は、客が来ないのはスリルが足りないせいだと思いこんだ。' },
    { sc: 'empty', who: 'ジョーカー', text: '仕掛けを取りあげて店で売り、化け物を呼び、ノルマで遊び手を追い立てた。' },
    { sc: 'jtable', who: 'ジョーカー', text: '……だが違った。足りなかったのはスリルじゃない。本気で遊んでくれる、だれかだったんだ。' },
    { sc: 'jtable', who: 'ジョーカー', text: '閉じこめて悪かったな。……もう一度だれかに、本気で遊んでほしかったんだ。' },
    { sc: 'later', text: 'それから――。最後の一台の Crazy Joker のうわさは、町じゅうに広がった。', fx: 'cheer' },
    { sc: 'later', text: '閉まっていた店は開け直され、レトロゲームの名所として、老若男女でにぎわうようになった。' },
    { sc: 'later', who: 'ジョーカー', text: 'また遊びに来いよ、{name}。……いつでも待ってるぜ、相棒。' },
    { sc: 'record', text: '', extra: record },
  ];
  openStory(root, { cls: 'finale ending', scenes: SCENES, beats, fill: (t) => fillLine(t, { name: save.name }), lastLabel: 'エンドレスへ', done: () => { offMusic(); done(); } });
}

/**
 * 通常のエンディング：扉は開くが、台は古ぼけたまま。記録と、台を完成させれば……のヒント。
 * done のあと、スキルツリーを持って最初からやり直す（main.ts。使い残したエンブレムは持ちこせる）
 */
export function openNormalEnding(root: HTMLElement, save: Save, done: () => void): void {
  const offMusic = music.override('ending');
  const r = save.clearRecord ?? { name: save.name, plays: save.quota.plays, bestGum: save.quota.bestGum, tier: 0 };
  const tier = Math.max(0, Math.min(4, r.tier));
  const who = CLOWN_NAME[tier];
  // 記録：数字の半券。持っていけるもの（スキルツリー・使い残したエンブレム）は札で。ヒントはピエロのセリフが言う
  const record = `<div class="ending-rec normal">
      <b class="er-title">ESCAPED</b><small class="er-sub">NORMAL END</small>
      <dl>${cell('NAME', esc(r.name), 0, true)}${cell('PLAYS', fmt(r.plays), 1)}${cell('BEST GUM', fmt(r.bestGum), 2)}${cell('CLOWN', esc(who), 3, true)}${(save.clears ?? 0) > 0 ? cell('CLEARS', `×${(save.clears ?? 0) + 1}`, 4) : ''}</dl>
      <div class="er-tags">${tag('SKILL TREE', 'emb', true)}<span class="k-tag k-tag--en" data-tone="emb"><i class="emb"></i>${fmt(save.emblems)}</span>${tag('KEEP', 'ink', true)}</div>
    </div>`;
  const scenes = { ...SCENES, ndoor: SCENES.ndoor + clownAt(tier), nrecord: `<i class="rays"></i>${clownAt(tier)}` };
  const beats: Beat[] = [
    { sc: 'ndoor', who, text: normalLine('door', tier, { name: save.name }), fx: 'open' },
    { sc: 'street', text: '扉の外は、いつもの夜の路地だった。振り返ると、閉まった店は暗いまま。だれも気にとめない。' },
    { sc: 'ndoor', who, text: normalLine('hint', tier, { name: save.name }), fx: 'clown' },
    { sc: 'nrecord', text: '', extra: record },
  ];
  openStory(root, { cls: 'finale ending normal', scenes, beats, fill: (t) => fillLine(t, { name: save.name }), lastLabel: '最初から挑む', done: () => { offMusic(); done(); } });
}
