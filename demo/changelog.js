export const APP_VERSION = '0.0.1';

export const CATEGORY_ORDER = ['added', 'changed', 'fixed'];

export const CATEGORY_LABELS = {
  added: '追加',
  changed: '変更',
  fixed: '修正',
};

export const CHANGELOG = [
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
