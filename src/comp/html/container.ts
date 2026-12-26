import type { Container } from '../../utils/interfaces.js';
import type { EventMessage } from '../../utils/types.js';

export class TopContainer {
    static topContainers = new Map<string, HTMLDivElement>();

    static getInstance(id: string): HTMLDivElement {
        return this.topContainers.getOrInsertComputed(id, () => document.getElementById(id) as HTMLDivElement);
    }
}

export class HTMLContainer implements Container {
    static instances = new Map<string, HTMLContainer>();
    static getInstance(id: string): HTMLContainer {
        let c = HTMLContainer.instances.get(id);
        if (!c) {
            c = new HTMLContainer(id);
            HTMLContainer.instances.set(id, c);
        }
        return c;
    }

    self: HTMLDivElement;
    attached: boolean = false;
    constructor(id: string) {
        if (this.constructor.name !== 'HTMLContainer')
            throw new Error("HTMLContainer cannot be instantiated directly");

        this.self = document.getElementById(id) as HTMLDivElement ?? document.createElement("div") as HTMLDivElement;
        this.self.id = id;
    }

    addHeader() {

    }

    handleComponentEvent(message: EventMessage): void {

    }
}