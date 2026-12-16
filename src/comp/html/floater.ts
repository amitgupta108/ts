import type { Container, UIComponent } from "../../utils/interfaces.js";
import type { FloaterDimension, EventMessage } from "../../utils/types.js";

export class Floater implements Container {
    self: HTMLDivElement;
    head: HTMLDivElement;
    resizer?: HTMLDivElement;
    component?: UIComponent;
    isResizable: boolean;
    isDraggable: boolean;

    constructor(id: string, dim: FloaterDimension) {
        this.self = document.createElement('div');
        this.self.id = id;
        this.self.classList.add('floater-window');

        this.self.style.top = `${dim.top}px`;
        this.self.style.left = `${dim.left}px`;
        this.self.style.width = `${dim.width}px`;
        //this.self.style.height = `${dim.height}px`;
        this.isResizable = dim.isResizable;
        this.isDraggable = dim.isDraggable;
        document.body.appendChild(this.self);

        this.head = document.createElement("div")
        this.head.id = id + '-header';
        this.head.classList.add("floater-header");
        this.self.appendChild(this.head);
        /*
            if (this.isResizable) {
                this.resizer = document.createElement("div");
                this.resizer.id = id + '-resizer';
                this.resizer.classList.add("floater-resizer-br");
                this.self.appendChild(this.resizer);
            }
            
            this.header.addEventListener("mousedown", (e: MouseEvent) => {
                isDragging = true;
                e.preventDefault();
                document.body.classList.add('is-dragging');
    
                // Record starting positions
                startX = e.clientX;
                startY = e.clientY;
                initialLeft = this.popup.offsetLeft;
                initialTop = this.popup.offsetTop;
    
                // Add global event listeners so cursor movements aren't lost if moving quickly
                document.addEventListener("mousemove", (e: MouseEvent) => this.dragPopup(e));
                document.addEventListener("mouseup", (e: MouseEvent) => this.stopDragPopup(e));
            });
    
            this.resizer.addEventListener("mousedown", (e: MouseEvent) => {
                isResizing = true;
                e.preventDefault();
                document.body.classList.add('is-dragging');
    
                // Record starting dimensions
                startX = e.clientX;
                startY = e.clientY;
                startWidth = this.popup.offsetWidth;
                startHeight = this.popup.offsetHeight;
    
                document.addEventListener("mousemove", (e: MouseEvent) => this.resizePopup(e));
                document.addEventListener("mouseup", (e: MouseEvent) => this.stopResizePopup(e));
            });
        }
    
        dragPopup(e: MouseEvent) {
            if (!isDragging) return;
            // Calculate distance cursor moved
            const deltaX = e.clientX - startX;
            const deltaY = e.clientY - startY;
    
            // Apply new coordinates to the popup boundary style
            this.popup.style.left = `${initialLeft + deltaX}px`;
            this.popup.style.top = `${initialTop + deltaY}px`;
        }
    
        stopDragPopup(e: MouseEvent) {
            isDragging = false;
            document.removeEventListener("mousemove", (e: MouseEvent) => this.dragPopup(e));
            document.removeEventListener("mouseup", (e: MouseEvent) => this.stopDragPopup(e));
    
            document.body.classList.remove('is-dragging');
        }
    
        resizePopup(e: MouseEvent) {
            if (!isResizing) return;
            const deltaX = e.clientX - startX;
            const deltaY = e.clientY - startY;
    
            // Constraints are controlled safely by min-width and min-height in CSS
            this.popup.style.width = `${startWidth + deltaX}px`;
            this.popup.style.height = `${startHeight + deltaY}px`;
        }
    
        stopResizePopup(e: MouseEvent) {
            isResizing = false;
            document.removeEventListener("mousemove", (e: MouseEvent) => this.resizePopup);
            document.removeEventListener("mouseup", (e: MouseEvent) => this.stopResizePopup);
    
            document.body.classList.remove('is-dragging');
        }
            */
    }

    init() {
        this.head.addEventListener('pointerdown', (e) => {
            if (e.target !== this.head) return;
            e.preventDefault(); // Stop text selection / canvas image dragging glitches

            // 1. Lock the mouse stream to this handle (this makes the overlay obsolete!)
            this.head.setPointerCapture(e.pointerId);
            document.body.classList.add('is-dragging');

            // Track starting points
            let startX = e.clientX;
            let startY = e.clientY;
            const initialLeft = this.self.offsetLeft;
            const initialTop = this.self.offsetTop;

            // 2. Global move listener
            const onPointerMove = (moveEvent: PointerEvent) => {
                const deltaX = moveEvent.clientX - startX;
                const deltaY = moveEvent.clientY - startY;

                this.self.style.left = `${initialLeft + deltaX}px`;
                this.self.style.top = `${initialTop + deltaY}px`;
            };

            // 3. Global release listener
            const onPointerUp = (upEvent: PointerEvent) => {
                document.body.classList.remove('is-dragging');

                // Safely release the browser pointer lock
                try {
                    this.head.releasePointerCapture(upEvent.pointerId);
                } catch (err) { }

                // Cleanup listeners immediately
                window.removeEventListener('pointermove', onPointerMove);
                window.removeEventListener('pointerup', onPointerUp);
            };

            // Attach to window so movement is smooth even if the mouse flies off the popup
            window.addEventListener('pointermove', onPointerMove);
            window.addEventListener('pointerup', onPointerUp);
        });
    }

    handleComponentEvent(message: EventMessage): void {

    }

    addComponent(comp: UIComponent, heading: string) {
        this.component = comp;
        this.self.appendChild(comp.container.self as HTMLDivElement);
        this.head.textContent = heading;
    }

    display(flag: boolean, options: any = {}) {
        this.self.style.display = flag ? 'flex' : 'none';
    }
}