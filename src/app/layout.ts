import { Resizer } from '../comp/html/resizer.js';
import { TradeButtons } from '../custom/tradebuttons.js';
import { TabGroup } from "../comp/html/tabgroup.js";
import type { FloaterDimension } from '../utils/types.js';
import { Floater } from "../comp/html/floater.js";
import { tg_1_id, tg_1_tabs, tg_2_id, tg_3_id, tg_3_tabs } from '../utils/constants.js';

export class Layout {

    resizers: {
        [key: string]: Resizer;
    } = {};

    tabGroups: {
        [key: string]: TabGroup;
    } = {};

    constructor() {
        this.resizers['left'] = new Resizer('h', 'h-resizer-left');
        this.resizers['right'] = new Resizer('h', 'h-resizer-right');
        this.resizers['vertical'] = new Resizer('v', 'v-resizer');
        this.resizers['left'].render('left-top-pane', 'left-bottom-pane', 0.06);
        this.resizers['right'].render('right-top-pane', 'right-bottom-pane', 0.5);
        this.resizers['vertical'].render('left-container', 'right-container', 0.6);

        this.tabGroups[tg_1_id] = new TabGroup(tg_1_id, 'left-bottom-pane');
        //this.tabGroups[tg_2_id] = new TabGroup(tg_2_id, 'right-top-pane');
        this.tabGroups[tg_3_id] = new TabGroup(tg_3_id, 'right-bottom-pane');
    }

    init(tabids: string[], eventer: EventTarget) {
        for (const tg of tabids) {
            const tabs = tg === tg_1_id ? tg_1_tabs : tg === tg_2_id ? [] : tg_3_tabs;
            this.tabGroups[tg]!.render(tabs, eventer);
        }
        customElements.define('trade-buttons', TradeButtons);
    }

    getTabGroup(id: string): TabGroup | undefined {
        return this.tabGroups[id];
    }

    newFloater(id: string, options: FloaterDimension) {
        return new Floater(id, options);
    }
}