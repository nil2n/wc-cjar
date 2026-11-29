# 改定歴 (Changelog)

`@nil2n/cjar` のリリース履歴と主な変更点をまとめています。デモページ上部のバージョン表示（`v0.0.1`）から開ける改定歴ダイアログと同期しています。

## [v0.0.1] - 2026-11-29

**初回リリース**

スクリプト 1 行で導入できる、ゼロ依存のフロントエンド完結型 Cookie 同意管理 Web Component（`<cjar-consent>`）を公開しました。

### 追加

- バナー・ネイティブ `<dialog>` 詳細設定モーダル・同意撤回リセット・Cookie 自動削除をまとめた `<cjar-consent>` を実装。
- Google Consent Mode v2（同期 `consent default` / 7 シグナル `consent update`）と遅延 `<script>` / `<iframe>` 制御に対応。
- テーマ（`auto` / `light` / `dark` / `light-only` / `dark-only`）・スキン（`minimal` / `soft`）・パレット（`navy` / `green` / `neutral`）・表示位置（`bottom` / `bottom-left` / `bottom-right`）と CSS 変数・`slot` 上書きに対応。
- Top Layer（`popover="manual"`）表示、スキップリンク直後への自動挿入、`data-mount-target` 指定、WCAG 2.2 AA 準拠のフォーカス・キーボード操作に対応。
