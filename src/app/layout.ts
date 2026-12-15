import { Resizer } from '../comp/html/resizer.js';
import { TradeButtons } from '../custom/tradebuttons.js';
import { TabGroup } from "../comp/html/tabgroup.js";
import type { FloaterDimension } from '../utils/types.js';
import { Floater } from "../comp/html/floater.js";

export class Layout {

    hlResizer: Resizer;
    hrResizer: Resizer;
    vResizer: Resizer;

    chart_group: TabGroup;
    oc_group: TabGroup;
    positions_group: TabGroup;

    //orderwindow: Floater;
    constructor(names: [string, string, string]) {

        this.hlResizer = new Resizer('h', 'h-resizer-left');
        this.hrResizer = new Resizer('h', 'h-resizer-right');
        this.vResizer = new Resizer('v', 'v-resizer');
        this.hlResizer.render('left-top-pane', 'left-bottom-pane', 0.06);
        this.hrResizer.render('right-top-pane', 'right-bottom-pane', 0.5);
        this.vResizer.render('left-container', 'right-container', 0.6);

        this.chart_group = new TabGroup(names[0], 'left-bottom-pane');
        this.oc_group = new TabGroup(names[1], 'right-top-pane');
        this.positions_group = new TabGroup(names[2], 'right-bottom-pane');
    }

    init(tabids: [string[], string[], string[]], eventer: EventTarget) {
        this.chart_group.render(tabids[0], eventer);
        this.oc_group.render(tabids[1], eventer);
        this.oc_group.createBasketToggle();
        this.positions_group.render(tabids[2], eventer);

        customElements.define('trade-buttons', TradeButtons);
    }

    getChartGroup(): TabGroup {
        return this.chart_group;
    }

    getOCGroup(): TabGroup {
        return this.oc_group;
    }

    getPositionsGroup(): TabGroup {
        return this.positions_group;
    }

    newFloater(id: string, options: FloaterDimension) {
        return new Floater(id, options);
    }
}