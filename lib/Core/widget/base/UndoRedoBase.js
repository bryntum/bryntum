import DomHelper from '../../helper/DomHelper.js';
import Container from '../Container.js';
import '../Combo.js';

DomHelper.loadStylesheet('Core/widget/base/UndoRedoBase.css');

// import Stylesheet from './UndoRedoBase.css' with { type : 'css' };
// DomHelper.applyStylesheet(Stylesheet, 'UndoRedoBase');

/**
 * @module Core/widget/base/UndoRedoBase
 */

/**
 * Abstract base class used by UndoRedo widgets in Scheduler and TaskBoard.
 *
 * @extends Core/widget/Container
 * @abstract
 */
export default class UndoRedoBase extends Container {

    static $name = 'UndoRedoBase';

    static type = 'undoredobase';

    static configurable = {
        // Documented on subclasses
        project : null,

        stm : null,

        /**
         * Configure as `true` to show "Undo" and "Redo" as button texts. The buttons always have a tooltip
         * as a hint to the user as to their purpose.
         * @config {Boolean}
         */
        text : null,

        /**
         * Button color for the undo and redo buttons. See {@link Core.widget.Button#config-color}.
         * @config {String}
         */
        color : null,

        /**
         * Configure as `true` to show "0" badge on the undo and redo buttons when they have no actions
         * left to perform. By default when there are no actions, no badge is displayed.
         * @config {Boolean}
         */
        showZeroActionBadge : null,

        cls : 'b-undo-controls b-toolbar',

        layoutStyle : {
            flexFlow : 'row nowrap',
            overflow : 'visible'
        },

        items : {
            undoBtn : {
                type     : 'button',
                icon     : 'b-icon-undo',
                tooltip  : 'L{UndoRedo.UndoLastAction}',
                onAction : 'up.onUndo'     // 'up.' means method is on a parent Widget.
            },
            transactionsCombo : {
                type                 : 'combo',
                valueField           : 'idx',
                flex                 : '1 1 auto',
                editable             : false,
                store                : {},
                emptyText            : 'L{UndoRedo.NoActions}',
                onAction             : 'up.onTransactionSelected',
                displayValueRenderer : 'up.transactionsDisplayValueRenderer'
            },
            redoBtn : {
                type     : 'button',
                icon     : 'b-icon-redo',
                tooltip  : 'L{UndoRedo.RedoLastAction}',
                onAction : 'up.onRedo'
            }
        },

        // This is treated as atomic by the Toolbar's menu overflow processing.
        overflowable : true
    };

    afterConstruct() {
        this.updateUndoRedoControls();
    }

    updateStm(stm) {
        this.detachListeners('undoredo');

        stm?.ion({
            name          : 'undoredo',
            recordingstop : 'updateUndoRedoControls',
            restoringstop : 'updateUndoRedoControls',
            queueReset    : 'updateUndoRedoControls',
            disabled      : 'updateUndoRedoControls',
            thisObj       : this
        });

        // Refresh when bound after construction
        if (!this.isConfiguring) {
            this.updateUndoRedoControls();
        }
    }

    changeItems(items) {
        const { undoBtn, redoBtn } = items;

        if (this.color) {
            undoBtn && (undoBtn.color = this.color);
            redoBtn && (redoBtn.color = this.color);
        }
        if (this.text) {
            undoBtn && (undoBtn.text = 'L{UndoRedo.Undo}');
            redoBtn && (redoBtn.text = 'L{UndoRedo.Redo}');
        }

        return super.changeItems(items);
    }

    updateProject(project) {
        this.stm = project.stm;
    }

    fillUndoRedoCombo() {
        const { transactionsCombo } = this.widgetMap;

        // The transactionsCombo may be configured away if only undo and redo buttons are wanted
        transactionsCombo && (transactionsCombo.items =
            [[0, 'Original data'], ...this.stm.queue.map((title, idx) => [idx + 1, title || `Transaction ${idx + 1}`])]
        );
    }

    updateUndoRedoControls() {
        const {
                stm,
                project,
                showZeroActionBadge
            }        = this,
            {
                undoBtn,
                redoBtn,
                transactionsCombo
            }        = this.widgetMap;

        // Not bound to a project yet
        if (!stm) {
            undoBtn.disabled = redoBtn.disabled = true;
            if (transactionsCombo) {
                transactionsCombo.items = [[0, 'Original data']];
                transactionsCombo.disabled = true;
            }
            return;
        }

        const
            // Make buttons non-interactive during STM restore operations (see handleSTMRestoringStop in SchedulerBasicProjectMixin)
            disabled = stm.disabled && project?._stmRestoringInProgress;

        undoBtn.element.inert = redoBtn.element.inert = disabled;

        // Skip further updates if restoring in progress, buttons will be re-enabled when stm is enabled again
        if (!disabled) {
            undoBtn.badge = stm.position || (showZeroActionBadge ? '0' : '');
            redoBtn.badge = (stm.length - stm.position) || (showZeroActionBadge ? '0' : '');

            undoBtn.disabled = !stm.canUndo;
            redoBtn.disabled = !stm.canRedo;

            this.fillUndoRedoCombo();

            if (transactionsCombo) {
                transactionsCombo.ariaLabel = transactionsCombo.initialConfig.ariaLabel ?? this.ariaLabel;
                transactionsCombo.disabled = transactionsCombo.store.count <= 1;
            }
        }
    }

    transactionsDisplayValueRenderer(record, combo) {
        const stmPos = this.stm?.position || 0;

        return `${stmPos} undo actions / ${combo.store.count - stmPos - 1} redo actions`;
    }

    onUndo() {
        const { stm, project } = this;

        if (stm.canUndo) {
            if (stm.revisionsEnabled) {
                project.queue(() => {
                    stm.undo();

                    return project.commitAsync();
                });
            }
            else {
                stm.undo();
            }
        }
    }

    onRedo() {
        const { stm, project } = this;

        if (stm.canRedo) {
            if (stm.revisionsEnabled) {
                project.queue(() => {
                    stm.redo();

                    return project.commitAsync();
                });
            }
            else {
                stm.redo();
            }
        }
    }

    onTransactionSelected(combo) {
        const
            { stm } = this,
            delta = stm.position - combo.value;

        if (delta > 0) {
            stm.canUndo && stm.undo(delta);
        }
        else if (delta < 0) {
            stm.canRedo && stm.redo(-delta);
        }
    }
}

UndoRedoBase.initClass();
