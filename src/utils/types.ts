import type { Bar } from "openalgo-charts"
import type { TStrategyName, TStrategyState, TStrategyType } from "./algotypes";

export interface AppProfile {
    startTime: number,
    lookbackstart: number,
    lookbackend: number,
    fExpiry: string,
    oExpiries: string[],
    stockCode: string,
    mode: string,
    appid: string
}

export interface Quote {
    symbol: string,
    ltp: number,
    ltt: number,
    key: string,
    exchange: string
}

export interface OHLC extends Bar {
    type?: string;
}

export interface Request {
    symbol: string;
    fExpiry?: string;
    stockCode: string;
}

export interface HistoryRequest extends Request {
    symbols: string[];
    startTime: number;
    endTime: number;
    interval: string;
}

export const ROWTYPE = {
    OPTIONCHAIN: 'optionchain',
    ORDERWINDOW: 'orderwindow',
    ORDERDISPLAY: 'orderdisplay'
} as const;

export type ROWTYPE = typeof ROWTYPE[keyof typeof ROWTYPE];


export const OPTIONTYPE = {
    CALL: 'CE',
    PUT: 'PE'
} as const;

export type OptionType = typeof OPTIONTYPE[keyof typeof OPTIONTYPE];

export interface Scrip {
    stockCode: string,
    expiry: string,
    strike: string,
    right: OptionType,
    name?: string,
}

export interface ExQuote extends Quote {
    scrip: Scrip
}

export const ACTION = {
    BUY: 'B',
    SELL: 'S'
} as const;

export type ACTION = typeof ACTION[keyof typeof ACTION];

export const ORDERTYPE = {
    MARKET: 'MKT',
    LIMIT: 'LMT',
    SLLMT: 'SL-LMT',
    SLMKT: 'SL-MKT'
} as const;

export type ORDERTYPE = typeof ORDERTYPE[keyof typeof ORDERTYPE];

export const ORDERSTATE = {
    NEW: 'NEW',
    OPENED: 'OPENED',
    CANCELLED: 'CANCELLED',
    COMPLETED: 'COMPLETED',
    SUBMITTED: 'SUBMITTED',
    REJECTED: 'REJECTED',
    PARTIAL: 'PARTIAL',
    FAILED: 'FAILED',
    AWAITED: 'AWAITED'
} as const;

export type ORDERSTATE = typeof ORDERSTATE[keyof typeof ORDERSTATE];

export type TOrder = {
    symbol: string;
    action: ACTION;
    quantity: number;
    ordertype: ORDERTYPE;
    state: ORDERSTATE;
    s_enabled?: boolean
}

export interface Order extends TOrder {
    sub?: {
        appid?: string;
        stockCode?: string;
        product?: string;
        lmt_price?: number;
        trg_price?: number;
        isModify?: boolean;
        orderid?: string;
        submit_t?: number;
    },
    exec?: {
        filled_q?: number;
        pricedAt?: number;
        exec_t?: number;
    },
    strg?: {
        type: TStrategyType;
        name: TStrategyName;
        state: TStrategyState;
        instance: string;
    },
    addnl?: {
        squareoff?: boolean;
    }
}

export interface OpenPosition {
    quantity: number;
    pnl: number;
    avgprice: number;
}

export interface BookedPosition {
    quantity: number;
    buyv: number;
    sellv: number;
}

export interface FloaterDimension {
    isDraggable: boolean;
    isResizable: boolean;
    top: number;
    left: number;
    width: number;
    height: number;
}

export interface ChartRequest {
    symbol: string;
    pricescale: string;
    visible: boolean;
    paneIndex: number;
}

export interface ChartLayout {
    symbol: string,
    pricescale: string,
    ema: boolean,
    label?: string
}

export interface EventMessage {
    recipient: string,
    key: string,
    value: string | string[]
}