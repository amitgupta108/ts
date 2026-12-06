export interface Container {
    self: HTMLDivElement;
}

export interface UIComponent {
    container: Container;

    handleContainerEvents(event: Event): void;
}