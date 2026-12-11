import { StringHelper } from '@bryntum/core-community';
import type { BryntumGridProps } from '@bryntum/grid-angular-community';
import { colorColumn, gridConfig } from './lib/gridConfig';

export const gridProps = {
    ...gridConfig,

    columns : [
        ...gridConfig.columns,
        {
            ...colorColumn,
            // The renderer outputs HTML: a <color-renderer> custom element, registered in App
            htmlEncode : false,
            renderer({ value } : { value : string }) {
                return StringHelper.xss`<color-renderer value="${value}"></color-renderer>`;
            }
        }
    ]
} satisfies BryntumGridProps;
