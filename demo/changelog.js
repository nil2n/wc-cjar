export const APP_VERSION = '0.1.0';

export const CATEGORY_ORDER = ['added', 'changed', 'fixed'];

export const CATEGORY_LABELS = {
  added: '追加',
  changed: '変更',
  fixed: '修正',
};

export const CHANGELOG = [
  {
    version: '0.1.0',
    date: '2026-12-27',
    title: 'バナー版追加・文言設定統一・余白確保オプション',
    summary:
      '通知バナーのみのバナー版（<cjar-banner>）を追加し、文言カスタマイズを属性と JSON（messages）へ統一しました。',
    changes: [
      {
        category: 'added',
        text: '通知バナーのみ（「同意する / 拒否する」2 ボタン）で導入できるバナー版（<cjar-banner>）を追加し、フッターからの再表示にも対応しました。',
      },
      {
        category: 'added',
        text: 'バナー表示中に画面下部のコンテンツが隠れないよう、自動で余白を確保する reserve-space オプションを追加しました。',
      },
      {
        category: 'added',
        text: '通常版・バナー版それぞれの Cookie ポリシー記載サンプル（日英テンプレート・Safari の制限補足含む）を追加しました。',
      },
      {
        category: 'changed',
        text: '文言のカスタマイズ方法を属性と JSON（messages）に統一し、どの導入方式でも同じ設定で上書きできるようにしました。',
      },
      {
        category: 'changed',
        text: 'デモサイト上部に「通常版 / バナー版」の切り替えを設け、機能やリファレンスをエディションごとに確認しやすくしました。',
      },
    ],
  },
  {
    version: '0.0.1',
    date: '2026-11-29',
    title: '初回リリース',
    summary:
      'スクリプト 1 行で導入できる、ゼロ依存のフロントエンド完結型 Cookie 同意管理 Web Component（<cjar-consent>）を公開しました。',
    changes: [
      {
        category: 'added',
        text: 'バナー・ネイティブ <dialog> 詳細設定モーダル・同意撤回リセット・Cookie 自動削除をまとめた <cjar-consent> を実装。',
      },
      {
        category: 'added',
        text: 'Google Consent Mode v2（同期 consent default / 7 シグナル consent update）と遅延 <script> / <iframe> 制御に対応。',
      },
      {
        category: 'added',
        text: 'テーマ（auto / light / dark / light-only / dark-only）・スキン（minimal / soft）・パレット（navy / green / neutral）・表示位置（bottom / bottom-left / bottom-right）と CSS 変数・slot 上書きに対応。',
      },
      {
        category: 'added',
        text: 'Top Layer（popover="manual"）表示、スキップリンク直後への自動挿入、data-mount-target 指定、WCAG 2.2 AA 準拠のフォーカス・キーボード操作に対応。',
      },
    ],
  },
];
