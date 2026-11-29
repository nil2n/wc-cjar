import { buildGcmSignals, pushGcmDefault, pushGcmUpdate } from './gcm';
import { ScriptGateController } from './script-gate';
import { clearConsent, deleteMatchingCookies, readConsent, writeConsent } from './storage';
import type {
  ConsentChangeDetail,
  ConsentChangeListener,
  ConsentChangeSource,
  ConsentRecord,
  GcmConsentMap,
  ResolvedCjarConfig,
} from './types';

export class CjarManager {
  private config: ResolvedCjarConfig;
  private record: ConsentRecord | null = null;
  private readonly scriptGate = new ScriptGateController();
  private readonly listeners = new Set<ConsentChangeListener>();
  private initialized = false;
  private gcmDefaultPushed = false;

  constructor(config: ResolvedCjarConfig) {
    this.config = config;
  }

  getConfig(): ResolvedCjarConfig {
    return this.config;
  }

  updateConfig(nextConfig: ResolvedCjarConfig, options: { skipGcmDefault?: boolean } = {}): void {
    this.config = nextConfig;
    if (this.initialized) {
      this.record = readConsent(this.config);
      if (this.config.gcm.enabled && !this.gcmDefaultPushed && !options.skipGcmDefault) {
        pushGcmDefault(
          this.config.gcm,
          buildGcmSignals(this.config.categories, this.getEffectiveCategories()),
        );
        this.gcmDefaultPushed = true;
      }
      this.scriptGate.applyConsent(this.getEffectiveCategories());
    }
  }

  initialize(options: { skipGcmDefault?: boolean } = {}): ConsentRecord | null {
    if (this.initialized) {
      return this.record;
    }
    this.initialized = true;
    this.record = readConsent(this.config);

    const effective = this.getEffectiveCategories();
    if (this.config.gcm.enabled && !options.skipGcmDefault && !this.gcmDefaultPushed) {
      pushGcmDefault(this.config.gcm, buildGcmSignals(this.config.categories, effective));
      this.gcmDefaultPushed = true;
    }

    this.scriptGate.applyConsent(effective);
    if (this.config.observeMutations) {
      this.scriptGate.startObserving(() => this.getEffectiveCategories());
    }

    return this.record;
  }

  hasSavedConsent(): boolean {
    return this.record !== null;
  }

  getConsent(): ConsentRecord | null {
    if (!this.record) {
      return null;
    }
    return {
      version: this.record.version,
      updatedAt: this.record.updatedAt,
      categories: { ...this.record.categories },
      gcm: { ...this.record.gcm },
    };
  }

  getEffectiveCategories(): Record<string, boolean> {
    const result: Record<string, boolean> = {};
    for (const category of this.config.categories) {
      if (category.required) {
        result[category.id] = true;
      } else if (this.record) {
        result[category.id] = Boolean(this.record.categories[category.id]);
      } else {
        result[category.id] = category.defaultEnabled;
      }
    }
    return result;
  }

  hasConsent(categoryId: string): boolean {
    const effective = this.getEffectiveCategories();
    return Boolean(effective[categoryId]);
  }

  getGcmSignals(): GcmConsentMap {
    return buildGcmSignals(this.config.categories, this.getEffectiveCategories());
  }

  acceptAll(): ConsentRecord {
    const allTrue: Record<string, boolean> = {};
    for (const category of this.config.categories) {
      allTrue[category.id] = true;
    }
    return this.updateConsent(allTrue, 'accept-all');
  }

  rejectAll(): ConsentRecord {
    const onlyRequired: Record<string, boolean> = {};
    for (const category of this.config.categories) {
      onlyRequired[category.id] = category.required;
    }
    return this.updateConsent(onlyRequired, 'reject-all');
  }

  updateConsent(
    categories: Record<string, boolean>,
    source: ConsentChangeSource = 'preferences',
  ): ConsentRecord {
    const previous = this.getConsent();
    const previousEffective = this.getEffectiveCategories();

    const normalizedCategories: Record<string, boolean> = {};
    for (const category of this.config.categories) {
      normalizedCategories[category.id] = category.required
        ? true
        : Boolean(categories[category.id]);
    }

    const gcmSignals = buildGcmSignals(this.config.categories, normalizedCategories);

    const nextRecord: ConsentRecord = {
      version: this.config.policyVersion,
      updatedAt: new Date().toISOString(),
      categories: normalizedCategories,
      gcm: gcmSignals,
    };

    this.record = nextRecord;
    writeConsent(this.config, nextRecord);

    const changedCategories: string[] = [];
    for (const category of this.config.categories) {
      const before = Boolean(previousEffective[category.id]);
      const after = Boolean(normalizedCategories[category.id]);
      if (before !== after) {
        changedCategories.push(category.id);
      }
      if (before && !after && category.cookies.length > 0) {
        deleteMatchingCookies(category.cookies, {
          domain: this.config.cookieDomain,
          path: this.config.cookiePath,
        });
      }
    }

    if (this.config.gcm.enabled) {
      pushGcmUpdate(this.config.gcm, gcmSignals);
    }

    this.scriptGate.applyConsent(normalizedCategories);

    const detail: ConsentChangeDetail = {
      consent: this.getConsent(),
      previous,
      categories: { ...normalizedCategories },
      gcm: { ...gcmSignals },
      changedCategories,
      source,
    };
    this.notify(detail);
    return nextRecord;
  }

  resetConsent(): void {
    const previous = this.getConsent();
    const previousEffective = this.getEffectiveCategories();

    clearConsent(this.config);
    this.record = null;

    const resetCategories = this.getEffectiveCategories();
    const changedCategories: string[] = [];
    for (const category of this.config.categories) {
      const before = Boolean(previousEffective[category.id]);
      const after = Boolean(resetCategories[category.id]);
      if (before !== after) {
        changedCategories.push(category.id);
      }
      if (before && !after && category.cookies.length > 0) {
        deleteMatchingCookies(category.cookies, {
          domain: this.config.cookieDomain,
          path: this.config.cookiePath,
        });
      }
    }

    const gcmSignals = buildGcmSignals(this.config.categories, resetCategories);
    if (this.config.gcm.enabled) {
      pushGcmUpdate(this.config.gcm, gcmSignals);
    }

    this.scriptGate.applyConsent(resetCategories);

    this.notify({
      consent: null,
      previous,
      categories: { ...resetCategories },
      gcm: { ...gcmSignals },
      changedCategories,
      source: 'reset',
    });
  }

  subscribe(listener: ConsentChangeListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  destroy(): void {
    this.scriptGate.stopObserving();
    this.listeners.clear();
  }

  private notify(detail: ConsentChangeDetail): void {
    for (const listener of this.listeners) {
      listener(detail);
    }
  }
}
