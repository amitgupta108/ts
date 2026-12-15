
import { ORDERSTATE, ORDERTYPE } from "./types.js";
import type { FloaterDimension, Order } from "./types.js";

export const AUTH_URL = 'https://127.0.0.1:1031/api/profile';

//export const host = 'https://d326ndd7qg08xl.cloudfront.net/';
//export const host = 'https://13.235.102.236:1029/'
export const host = 'http://127.0.0.1:1025/';

export const tg_1_id: string = 'charts';
export const tg_2_id: string = 'optionchains';
export const tg_3_id: string = 'positions';

export const tg_1_tabs = ["Chart1", "Chart2"];
export const tg_3_tabs = ["Positions", "Orderbook", "NetPosition"];

export const order_template = {
    product: 'NRML',
    state: ORDERSTATE.NEW,
    isModify: false,
    ordertype: ORDERTYPE.MARKET,
    quantity: 1,
    autosl: false,
};

export const STRIKE_SIZE = {
    NIFTY: 50,
    CRUDEOIL: 50
};

export const LOT_SIZE = {
    NIFTY: 65,
    CRUDEOIL: 100
};

export const FloaterDefault: FloaterDimension = {
    isDraggable: true,
    isResizable: false,
    top: 40,
    left: 420,
    width: 420,
    height: 88
}