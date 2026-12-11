import type { FunctionComponent } from 'react';

interface ColorRendererProps {
    value : string
}

const ColorRenderer : FunctionComponent<ColorRendererProps> = ({ value }) => (
    // The color comes from the record, so it cannot be a static class in App.scss
    <div className="color-swatch" style={{ background : `var(--b-color-${value.toLowerCase()})` }}/>
);

export default ColorRenderer;
