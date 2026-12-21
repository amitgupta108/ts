export const STRATEGYTYPES = {
    ORDER: 'order',
    QUOTE: 'quote',
    TIME: 'time'
} as const;
export type TStrategyType = typeof STRATEGYTYPES[keyof typeof STRATEGYTYPES];

export const STRATEGYNAMES = {
    SLONLY: 'slonly',
    OVERNIGHT: 'overnight',
} as const;
export type TStrategyName = typeof STRATEGYNAMES[keyof typeof STRATEGYNAMES];

export const STRATEGYSTATES = {
    NEW: 'new',
    INIT: 'initialized',
    DEPLOYED: 'deployed',
    PAUSED: 'paused',
    COMPLETED: 'completed',
    ERRORED: 'errored'
} as const;
export type TStrategyState = typeof STRATEGYSTATES[keyof typeof STRATEGYSTATES];

export const EVALUNITS = {
    POINTS: 'points',
    PERCENT: 'percent'
} as const;
export type TEvalUnit = typeof EVALUNITS[keyof typeof EVALUNITS];

export const STRATEGYACTIONS = {
    BUY_MKT: 'BUY_MKT',
    SELL_MKT: 'SELL_MKT',
    BUY_LMT: 'BUY_LMT',
    SELL_LMT: 'SELL_LMT',
    SQOFF_SL: 'SQOFF_SL',
    SQOFF_TP: 'SQOFF_TP',
    SQOFF_ALL: 'SQOFALL',
    ADD: 'ADD',
    REDUCE: 'REDUCE'
} as const;
export type TStrategyAction = typeof STRATEGYACTIONS[keyof typeof STRATEGYACTIONS];

export type TTickSize = number;
export type TFrequency = number;

export interface StrategyMetadata {
    instanceid: string,
    type: TStrategyType,
    name: TStrategyName,
    state: TStrategyState,
    deploy_t?: number,
    finish_t?: number
}

export interface StrategyParams {
    unit: TEvalUnit,
    action: TStrategyAction,
    value: number
}