import type { Container } from '../../utils/interfaces.js'
import { AppEvent } from '../../utils/event.js';

export class HTMLContainer extends EventTarget implements Container {

    static instances = new Map<string, HTMLContainer>();

    static getInstance(id: string): HTMLContainer {
        let c = HTMLContainer.instances.get(id);
        if (!c) {
            c = new HTMLContainer(id);
            this.instances.set(id, c);
        }
        return c;
    }

    self: HTMLDivElement;
    constructor(id: string) {
        super();
        if (this.constructor.name !== 'HTMLContainer') {
            throw new Error("HTMLContainer cannot be instantiated directly");
        }
        let div = document.getElementById(id) as HTMLDivElement;
        if (!div) {
            div = document.createElement("div") as HTMLDivElement;
            div.id = id;
            document.body.appendChild(div);
        }
        this.self = div;
    }

    notifyEvent(type: string, targetid: string): void {
        this.dispatchEvent(new AppEvent(type, this.self.id, targetid));
    }
}