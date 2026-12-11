import { ChangeDetectionStrategy, Component, Injector, ViewEncapsulation, inject } from '@angular/core';
import { createCustomElement } from '@angular/elements';
import { BryntumCoreModule } from '@bryntum/core-angular-community';
import { BryntumGridModule } from '@bryntum/grid-angular-community';
import { gridProps } from './demo.config';
import { ColorRenderer } from './color-renderer/color-renderer';

@Component({
    selector        : 'app-root',
    imports         : [BryntumCoreModule, BryntumGridModule],
    templateUrl     : './app.html',
    styleUrl        : './app.scss',
    // Bryntum drives its own DOM imperatively, so the host never needs Angular-triggered re-checks
    changeDetection : ChangeDetectionStrategy.OnPush,
    // Bryntum styles are global; component scoping would never reach its off-host elements (popups, tooltips)
    encapsulation   : ViewEncapsulation.None
})
export class App {

    protected readonly gridProps = gridProps;

    constructor() {
        // The Color column renderer returns a <color-renderer> tag; the guard skips a second define on hot reload
        if (!customElements.get('color-renderer')) {
            customElements.define('color-renderer', createCustomElement(ColorRenderer, { injector : inject(Injector) }));
        }
    }
}
