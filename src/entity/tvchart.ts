import type { UIApp } from "../app/ui.js";
import { HTMLContainer } from "../comp/html/container.js";
import type { UIComponent } from "../utils/interfaces.js";
import { createChart, type IChartApi } from "lightweight-charts";

export class TVChart implements UIComponent {

    self: IChartApi;
    container: HTMLContainer;
    parent: UIApp;

    constructor(id: string, parent: UIApp) {
        this.container = new HTMLContainer(id);
        this.parent = parent;

        this.self = createChart(this.container.self, {
            autoSize: true,
            layout: {
                textColor: '#f4f4f48b',
                background: { color: '#1d1616c8' },
                attributionLogo: false,
            },
        });
        this.container.self.style.position = 'relative';
        this.container.self.style.height = '95%';
        this.container.self.style.width = '100%';
    }

    notify(event: Event) {

    }

}