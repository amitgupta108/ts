import type { Container } from '../../utils/interfaces.js'

export class HTMLContainer implements Container {
    self: HTMLDivElement;

    constructor(id: string) {
        this.self = document.getElementById(id) as HTMLDivElement ?? document.createElement("div");
        this.self.id = id;
    }
}