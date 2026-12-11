import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
    selector        : 'app-color-renderer',
    template        : '<div class="color-swatch" [style.background]="\'var(--b-color-\' + value().toLowerCase() + \')\'"></div>',
    styles          : ['.color-swatch { width : 1.5em; height : 1.5em; border-radius : 50%; }'],
    changeDetection : ChangeDetectionStrategy.OnPush
})
export class ColorRenderer {
    readonly value = input('');
}
