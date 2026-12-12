// IMPORTANT - adding imports here can create problems for Base class

import Helpers from './Helpers.js';
import Objects from './util/Objects.js';
import BrowserHelper from './BrowserHelper.js';

/**
 * @module Core/helper/StringHelper
 */

let charsToEncode, entitiesToDecode, htmlEncodeRe, htmlDecodeRe;

const
    camelLettersRe = /([a-z0-9])([A-Z])/g,
    crlfRe         = /[\n\r]/g,
    escapeRegExpRe = /[.*+?^${}()|[\]\\]/g, // same as NPM escape-string-regexp
    htmlRe         = /&(?:\w+|#(?:\d+|x[0-9a-f]+));?|<\w[^>]*>/i,
    jsCommentRe    = /(?<!:)\/\/.*|\/\*[\s\S]*?\*\//g,
    idRe           = /(^[^a-z]+[^\w]+)/gi,
    whiteSpaceRe   = /\s+/,
    domIdRe        = /[^a-zA-Z0-9_\-:.]+/g,
    boldItalicMDRe = /(\*{3}|_{3})(.*?)\1/g,
    boldMDRe       = /(\*\*|__)(.*?)\1/g,
    italicMDRe     = /([*_])(.*?)\1/g,
    // Schemes that run script or render markup when followed
    unsafeHrefProtocols = new Set(['javascript:', 'vbscript:', 'data:']),
    unsafeHtmlTags      = new Set(['script', 'style', 'iframe', 'frame', 'frameset', 'object', 'embed', 'link', 'meta', 'base', 'form', 'svg', 'math', 'template', 'noscript']),
    urlHtmlAttributes   = new Set(['href', 'src', 'action', 'formaction', 'poster', 'xlink:href']),

    htmlDecoder = (m, captured) => entitiesToDecode[captured.toLowerCase()] || String.fromCharCode(parseInt(captured.substr(2), 10)),
    htmlEncoder = (m, captured) => charsToEncode[captured],

    hyphenateCamelLetters = (all, g1, g2) => {
        return `${g1}-${g2.toLowerCase()}`;
    },
    separateCamelLetters = (all, g1, g2) => {
        return `${g1} ${g2.toLowerCase()}`;
    },
    replaceNonIdChar    = c => {
        if (c) {
            return `_x${[...c].map((ch) => ch.charCodeAt(0).toString(16)).join('')}`;
        }
        return '__blank__';
    },
    // Prototype-less, so a string sharing a name with an `Object.prototype` member is a cache miss
    hyphenateCache     = Object.create(null),
    separatedCache     = Object.create(null),
    // Adopted from https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Errors/Cyclic_object_value
    ancestors          = [],
    // For markdown processing
    processLine = (line, listStack) => {
        // Handle headers
        const headerMatch = line.match(/^(#{1,6})\s(.+)/);
        if (headerMatch) {
            const
                level = headerMatch[1].length,
                text = processInlineStyles(headerMatch[2]);

            return `<h${level}>${text}</h${level}>`;
        }

        // Handle ordered lists first (more specific pattern)
        const olMatch = line.match(/^(\s*)(\d+\.)\s(.+)/);
        if (olMatch) {
            const
                [, indent,, text] = olMatch,
                indentLevel = Math.floor(indent.length / 2);

            return processListItem('ol', text, indentLevel, listStack);
        }

        // Handle unordered lists
        const ulMatch = line.match(/^(\s*)([*\-+])\s(.+)/);
        if (ulMatch) {
            const
                [, indent,, text] = ulMatch,
                indentLevel = Math.floor(indent.length / 2);

            return processListItem('ul', text, indentLevel, listStack);
        }

        // Close any open lists when encountering non-list content
        let result = '';

        if (listStack.length > 0) {
            const closeTags = closeAllLists(listStack);
            result += closeTags;
        }

        // Regular paragraph text
        return result + line.trim() ? `<p>${processInlineStyles(line.trim())}</p>` : '';
    },
    // For markdown processing
    processListItem = (listType, text, indentLevel, listStack) => {
        let output = '';

        // If this is a new list or we're at root level with a different list type
        if (listStack.length === 0 || (indentLevel === 0 && listStack[0] !== listType)) {
            // Close any existing lists
            output += closeAllLists(listStack);
            // Start new root list
            output += `<${listType}>\n`;
            listStack.push(listType);
        }
        // Handle deeper nesting
        else if (indentLevel > listStack.length - 1) {
            // Going deeper
            while (listStack.length - 1 < indentLevel) {
                output += `<${listType}>\n`;
                listStack.push(listType);
            }
        }
        // Handle moving back up
        else if (indentLevel < listStack.length - 1) {
            // Going back up
            while (listStack.length - 1 > indentLevel) {
                output += `</${listStack.pop()}>\n`;
            }
        }
        // Same level but different list type
        else if (listStack[indentLevel] !== listType) {
            output += `</${listStack[indentLevel]}>\n`;
            output += `<${listType}>\n`;
            listStack[indentLevel] = listType;
        }

        // Add the list item
        output += `<li>${processInlineStyles(text)}</li>\n`;
        return output;
    },
    // For markdown processing
    closeAllLists = (listStack) => {
        let output = '';
        while (listStack.length > 0) {
            output += `</${listStack.pop()}>\n`;
        }
        return output;
    },
    // For markdown processing
    processInlineStyles = (text) => {
        return text
            .replace(boldItalicMDRe, '<strong><em>$2</em></strong>')    // Bold and Italic
            .replace(boldMDRe, '<strong>$2</strong>')                   // Bold
            .replace(italicMDRe, '<em>$2</em>');                        // Italic
    };

/**
 * A static utility class providing common string manipulation methods such as HTML encoding, camelCase
 * conversion, regular expression escaping, and markdown-to-HTML processing.
 *
 * ```javascript
 * StringHelper.encodeHtml('<script>alert("xss")</script>');
 * // '&lt;script&gt;alert("xss")&lt;/script&gt;'
 *
 * StringHelper.capitalize('hello'); // 'Hello'
 * StringHelper.hyphenate('fontSize'); // 'font-size'
 * ```
 *
 * ## Useful functions
 *
 * | Function                                  | Description                                         |
 * |-------------------------------------------|-----------------------------------------------------|
 * | {@link #function-encodeHtml-static}       | Encode HTML entities in a string                    |
 * | {@link #function-capitalize-static}       | Capitalize the first letter of a string             |
 * | {@link #function-hyphenate-static}        | Convert camelCase string to hyphen-case             |
 * | {@link #function-escapeRegExp-static}     | Escape special RegExp characters in a string        |
 *
 * ## See also
 *
 * - {@link Core.helper.DomHelper} - DOM element creation and manipulation
 * - {@link Core.helper.DateHelper} - Date formatting and parsing
 *
 */
export default class StringHelper {
    static $name = 'StringHelper';

    //region Transform

    static circularReplacer(key, value) {
        // Don't go deep on Bryntum class instances for comparison
        if (value?.isBase) {
            return value.id;
        }
        if (value && typeof value === 'object') {
            // `this` is the object that value is contained in, i.e., its direct parent.
            while (ancestors.length && ancestors[ancestors.length - 1] !== this) {
                ancestors.pop();
            }
            if (ancestors.includes(value)) {
                return '[Circular]';
            }
            ancestors.push(value);
        }
        return value;
    }

    /**
     * Capitalizes the first letter of a string, "myString" -> "MyString".
     * @param {String} string The string to capitalize
     * @returns {String} The capitalized string or the value of `string` if falsy.
     * @category String formatting
     */
    static capitalize(string) {
        return string && (string[0].toUpperCase() + string.slice(1));
    }

    /**
     * Makes the first letter of a string lowercase, "MyString" -> "myString".
     * @param {String} string The string to un-capitalize.
     * @returns {String} The un-capitalized string or the value of `string` if falsy.
     * @category String formatting
     */
    static uncapitalize(string) {
        return string && (string[0].toLowerCase() + string.slice(1));
    }

    /**
     * Converts the passed camelCased string to a hyphen-separated string. eg "minWidth" -> "min-width"
     * @param {String} string The string to convert.
     * @returns {String} The string with adjoining lower and upper case letters
     * separated by hyphens and converted to lower case.
     * @category String formatting
     * @internal
     */
    static hyphenate(string) {
        if (!string) {
            return '';
        }

        // Cached since it is used heavily by DomHelper.sync()
        if (string in hyphenateCache) {
            return hyphenateCache[string];
        }
        return hyphenateCache[string] = string.replace(camelLettersRe, hyphenateCamelLetters);
    }

    static unhypenate(string) {
        if (!string) {
            return '';
        }

        return string.replace(/-([a-z])/g, (all, g1) => g1.toUpperCase());
    }

    /**
     * Converts the passed camelCased string to a hyphen-separated attribute name when it has a recognized prefix.
     * Use for e.g. `dataUserId` -> `data-user-id` or `ariaDescribedBy` -> `aria-described-by`.
     * @param {String} string The string to convert.
     * @returns {String} The string with adjoining lower and upper case letters
     * separated by hyphens and converted to lower case, or the unmodified input.
     * @category String formatting
     * @internal
     */
    static hyphenateAttributeName(string) {
        return (/^(data|aria)[A-Z]/.test(string))
            ? string
                .replace(/^(data|aria)([A-Z])/, (_, prefix, firstChar) =>
                    `${prefix}-${firstChar}`)
                .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
                .toLowerCase()
            : string;
    }

    /**
     * Converts the passed camelCased string to a capitalized, space-separated string. eg "startDate" -> "Start date".
     * @param {String} string The string to convert.
     * @returns {String} The string with spaces separating words.
     * @category String formatting
     * @internal
     */
    static separate(string) {
        if (!string) {
            return '';
        }

        // Cached since it may be used heavily
        if (string in separatedCache) {
            return separatedCache[string];
        }
        return separatedCache[string] = this.capitalize(string.replace(camelLettersRe, separateCamelLetters));
    }

    /**
     * Creates an alphanumeric identifier from any passed string. Encodes spaces and non-alpha characters.
     * @param {String} inString The string from which to strip non-identifier characters.
     * @returns {String}
     * @category Misc
     * @internal
     */
    static createId(inString) {
        return String(inString).replace(idRe, replaceNonIdChar);
    }

    static makeValidDomId(id, replaceValue = '') {
        if (id == null) {
            return null;
        }

        return String(id).replace(domIdRe, replaceValue);
    }

    //endregion

    //region Html

    /**
     * Escapes special RegExp characters.
     * @param {String} string String to escape
     * @privateparam {String} [flags] Optional flags
     * @returns {String} Escaped string
     */
    static escapeRegExp(string, flags) {
        // $& means the whole matched string
        let ret = string.replace(escapeRegExpRe, '\\$&');

        if (flags !== undefined) {
            ret = new RegExp(ret, flags);
        }

        return ret;
    }

    /**
     * This method decodes HTML entities and returns the original HTML.
     *
     * See also {@link #function-encodeHtml-static}.
     * @param {String} str
     * @returns {String}
     * @category HTML
     */
    static decodeHtml(str) {
        return str && String(str).replace(htmlDecodeRe, htmlDecoder);
    }

    /**
     * This method encodes HTML entities and returns a string that can be placed in the document and produce the
     * original text rather than be interpreted as HTML. Using this method with user-entered values prevents those
     * values from executing as HTML (i.e., a cross-site scripting or "XSS" security issue).
     *
     * See also {@link #function-decodeHtml-static}.
     * @param {String|Number} str
     * @returns {String}
     * @category HTML
     */
    static encodeHtml(str = '') {
        return str && String(str).replace(htmlEncodeRe, htmlEncoder);
    }

    /**
     * This method is similar to {@link #function-encodeHtml-static} except that `\n` and `\r` characters in the
     * given `str` are replaced by `<br>` tags _after_ first being encoded by {@link #function-encodeHtml-static}.
     * @param {String} str
     * @returns {String}
     * @category HTML
     * @internal
     */
    static encodeHtmlBR(str) {
        return StringHelper.encodeHtml(str)?.replace(crlfRe, '<br>');
    }

    /**
     * Returns `true` if the provided `text` contains special HTML characters.
     * @param {String} text
     * @returns {Boolean}
     * @category HTML
     * @internal
     */
    static isHtml(text) {
        if (typeof text !== 'string') {
            return false;
        }

        // Strip JS comments before testing so that build-system directives like
        // remove-on-release or remove-on-transpile inside comments don't
        // produce false positives
        const stripped = text.replace(jsCommentRe, '');

        return htmlRe.test(stripped);
    }

    /**
     * Initializes HTML entities used by {@link #function-encodeHtml-static} and {@link #function-decodeHtml-static}.
     * @param {Object} [mappings] An object whose keys are characters that should be encoded and values are the HTML
     * entity for the character.
     * @private
     */
    static initHtmlEntities(mappings) {
        mappings = mappings || {
            '&' : '&amp;',
            '>' : '&gt;',
            '<' : '&lt;',
            '"' : '&quot;',
            "'" : '&#39;'
        };

        const chars = Object.keys(mappings);

        // Maps '<' to '&lt;'
        charsToEncode = mappings;

        // Inverts the mapping so we can convert '&lt;' to '<'
        entitiesToDecode = chars.reduce((prev, val) => {
            prev[mappings[val]] = val;
            return prev;
        }, {});

        // Creates a regex char set like /([<&>])/g to match the characters that need to be encoded (escaping any of
        // the regex charset special chars '[', ']' and '-'):
        htmlEncodeRe = new RegExp(`([${chars.map(c => '[-]'.includes(c) ? '\\' + c : c).join('')}])`, 'g');

        // Creates a regex like /(&lt;|&amp;|&gt;)/ig to match encoded entities... good news is that (valid) HTML
        // entities do not contain any regex special characters:
        htmlDecodeRe = new RegExp(`(${Object.values(mappings).join('|')}|&#[0-9]+;)`, 'ig');
    }

    static cls(strings, ...values) {
        const buf = [];

        let i = values.length;

        buf[i] = strings[i];

        while (i-- > 0) {
            buf[i] = strings[i] + StringHelper.hyphenate(values[i]).toLowerCase();
        }

        return buf.join('');
    }

    /**
     * Parses Markdown text into HTML. HTML in the text is kept, but the result is sanitized with
     * {@link #function-sanitizeHtml-static}, so scripts, event handler attributes and unsafe URLs are removed.
     * @param {String} md The Markdown text to parse
     * @returns {String} The Markdown text converted to HTML
     * @internal
     */
    static parseMarkdown(md) {
        if (!md) {
            return '';
        }

        // Split into lines
        const
            lines = md.split('\n'),
            // Track list state
            listStack = [];
        let result = '';

        // Process each line
        for (const line of lines) {
            if (line.trim()) {
                result += processLine(line, listStack) + '\n';
            }
        }

        // Close any remaining lists
        result += closeAllLists(listStack);

        return StringHelper.sanitizeHtml(result.trim());
    }

    /**
     * Removes active content from an HTML string: elements which can run script or load other documents, event
     * handler attributes, and `href`, `src` etc. attributes using a `javascript:`, `vbscript:` or `data:` scheme.
     * Other markup is kept. Uses the browser's native `Element.setHTML()` sanitizer when available, otherwise
     * parses the string in an inert `template`, so nothing in it runs or loads.
     * @param {String} html The HTML to sanitize
     * @returns {String} The sanitized HTML
     * @internal
     */
    static sanitizeHtml(html) {
        if (!html) {
            return html;
        }

        // Prefer the browser's native HTML Sanitizer API when available
        if (Element.prototype.setHTML) {
            const div = document.createElement('div');

            div.setHTML(html);

            return div.innerHTML;
        }

        const template = document.createElement('template');

        template.innerHTML = html;

        template.content.querySelectorAll('*').forEach(el => {
            if (unsafeHtmlTags.has(el.localName)) {
                el.remove();
                return;
            }

            for (const { name, value } of [...el.attributes]) {
                if (name.startsWith('on') || name === 'style' || name === 'srcdoc' || (urlHtmlAttributes.has(name) && !StringHelper.getSafeHref(value.trim()))) {
                    el.removeAttribute(name);
                }
            }
        });

        return template.innerHTML;
    }

    /**
     * Converts letters with diacritics to their base letter equivalents. For example, "Ångström" becomes "Angstrom".
     * @param {String} str The string to process.
     * @returns {String} The processed string with diacritics removed.
     */
    static stripDiacritics(str) {
        // 1. Normalize the string to the NFD (Canonical Decomposition) form.
        // This breaks characters like 'Å' (U+00C5) into two parts:
        // the base letter 'A' (U+0041) and the ring diacritic (U+030A).
        // 2. Use a regular expression to match and replace all diacritics.
        // The pattern /\p{Diacritic}/gu matches all diacritical marks
        // (Unicode property escape).
        return str?.normalize?.('NFD').replace(/\p{Diacritic}/gu, '') || str;
    }

    /**
     * Removes all HTML tags from the passed string and decodes HTML entities.
     * @param {String} str The string from which to remove HTML tags.
     * @returns {String} The string stripped of HTML tags.
     * @category HTML
     */
    static stripHtmlTags(html) {
        if (!html) {
            return html;
        }
        const template = document.createElement('template');
        template.innerHTML = html;
        return template.content.textContent;
    }

    //endregion

    //region JSON

    /**
     * Parses JSON inside a try-catch block. Returns null if the string could not be parsed.
     *
     * @param {String} string String to parse
     * @returns {Object} Resulting object or `null` if parse failed
     * @category JSON
     */
    static safeJsonParse(string) {
        let parsed = null;

        try {
            parsed = JSON.parse(string);
        }
        catch {
        }

        return parsed;
    }

    /**
     * Stringifies an object inside a try-catch block. Returns null if an exception is encountered.
     *
     * See [JSON.stringify on MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify)
     * for more information on the arguments.
     *
     * @param {Object} object The object to stringify
     * @param {Function|'circular'|String[]|Number[]} [replacer] A function or array of string/number used to determine
     * properties to include in the JSON string. Also accepts the string 'circular' to use a built-in replacer handling
     * circular references, by replacing them with `'[Circular]'`.
     * See [MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Errors/Cyclic_object_value) for more
     * information.
     * @param {String|Number} [space] Number of spaces to indent or string used as whitespace
     * @returns {String} Resulting object or null if stringify failed
     * @category JSON
     */
    static safeJsonStringify(object, replacer = null, space = null) {
        let result = null;

        try {
            if (replacer === 'circular') {
                ancestors.length = 0;
                replacer = this.circularReplacer;
            }

            result = JSON.stringify(object, replacer, space);
        }
        catch {}

        return result;
    }

    //endregion

    //region Split & join

    /**
     * Joins all given paths together using the separator as a delimiter and normalizes the resulting path.
     * @param paths {Array} array of paths to join
     * @param pathSeparator [{String}] path separator. Default value is '/'
     * @returns {String}
     * @category Misc
     * @internal
     */
    static joinPaths(paths, pathSeparator = '/') {
        return paths.join(pathSeparator).replace(new RegExp('\\' + pathSeparator + '+', 'g'), pathSeparator);
    }

    /**
     * Returns the provided string split on whitespace. If the string is empty or consists of only whitespace, the
     * returned array will be empty. If `str` is not a string, it is simply returned. This allows `null` or already
     * split strings (arrays) to be passed through.
     *
     * For example:
     * ```
     *  console.log(StringHelper.split(' abc def xyz   '));
     *  > ['abc', 'def', 'xyz']
     *  console.log(StringHelper.split(''));
     *  > []
     * ```
     * Compare to the standard `split()` method:
     * ```
     *  console.log(' abc def xyz   '.split(/\s+/));
     *  > ['', 'abc', 'def', 'xyz', '']
     *  console.log(''.split(/\s+/));
     *  > ['']
     * ```
     * @param {String} str
     * @param {String|RegExp} delimiter
     * @returns {String[]}
     * @category Misc
     * @internal
     */
    static split(str, delimiter = whiteSpaceRe) {
        let ret = str;

        if (typeof ret === 'string') {
            ret = str.trim();  // w/o trim() whitespace on the ends will give us '' in the array
            ret = ret ? ret.split(delimiter) : []; // also ''.split() = ['']
        }

        return ret;
    }

    //endregion

    //region XSS

    /**
     * This is a tagged template function that performs HTML encoding on replacement values to avoid XSS (Cross-Site
     * Scripting) attacks.
     *
     * For example:
     *
     * ```javascript
     *  eventRenderer(eventRecord) {
     *      return StringHelper.xss`<span class="${eventRecord.attrib}">${eventRecord.name}</span>`;
     *  }
     * ```
     *
     * @param {TemplateStringsArray} strings The template string array
     * @param {...any} values The interpolated values in the template string
     * @returns {String} The encoded string
     * See {@link Core.helper.StringHelper#function-encodeHtml-static}.
     */
    static xss(strings, ...values) {
        const buf = [];

        let i = values.length;

        buf[i] = strings[i];

        while (i-- > 0) {
            buf[i] = strings[i] + StringHelper.encodeHtml(values[i]);
        }

        return buf.join('');
    }

    /**
     * This is a tagged template function that performs HTML encoding on replacement values to avoid XSS (Cross-Site
     * Scripting) attacks. Unlike {@link Core.helper.StringHelper#function-xss-static}, this method converts `\n` and
     * `\r` characters into `<br>` tags.
     *
     * For example:
     *
     * ```javascript
     *  eventRenderer(eventRecord) {
     *      return StringHelper.xssBR`<span class="${eventRecord.attrib}">${eventRecord.name}</span>`;
     *  }
     * ```
     *
     * See {@link Core.helper.StringHelper#function-encodeHtmlBR-static}.
     * @internal
     */
    static xssBR(strings, ...values) {
        const buf = [];

        let i = values.length;

        buf[i] = strings[i];

        while (i-- > 0) {
            buf[i] = strings[i] + StringHelper.encodeHtmlBR(values[i]);
        }

        return buf.join('');
    }

    /**
     * Returns the passed `href` if it is safe to use as a link target, or `null` if it is empty, cannot be parsed or
     * uses a `javascript:`, `vbscript:` or `data:` scheme. The scheme is checked on the URL as the browser parses it.
     * @param {String} href The link target to check
     * @returns {String|null}
     * @internal
     */
    static getSafeHref(href) {
        if (!href) {
            return null;
        }

        // Without a colon there is no scheme, so the value is a relative URL
        if (!String(href).includes(':')) {
            return href;
        }

        try {
            return unsafeHrefProtocols.has(new URL(href, 'https://base.invalid/').protocol) ? null : href;
        }
        catch {
            return null;
        }
    }

    //endregion

    //region JavaScript string

    /**
     * Converts a value to a JavaScript string (not JSON).
     *
     * For example a date to `"new Date(y, m, d)"`, an array to `"[...]"` etc.
     *
     * @param {*} value
     * @param {Object} [options]
     * @returns {String}
     * @internal
     */
    static toJavaScriptValue(value, options) {
        const type = Objects.typeOf(value);

        if (type === 'boolean' || type === 'string' || type === 'number' || value === null) {
            return StringHelper.safeJsonStringify(value);
        }

        if (value === globalThis) {
            return 'window';
        }
        if (type === 'date') {
            return `new Date(${value.getFullYear()}, ${value.getMonth()}, ${value.getDate()}, ${value.getHours()}, ${value.getMinutes()}, ${value.getSeconds()}, ${value.getMilliseconds()})`;
        }
        if (type === 'array') {
            return `[${value.map(v => StringHelper.toJavaScriptValue(v, options))}]`;
        }
        if (type === 'object' || type === 'instance') {
            return this.toJavaScriptString(value, options);
        }
        if (type === 'function') {
            let contents = value.toString();

            // async myFunction() {} => async function() {}
            if (contents.match(/^async (\w+?)\(/)) {
                contents = contents.replace(/^async (\w+?)\(/, 'async function(');
            }
            // Not an arrow fn? Replace name with function since we always add prop name prior to getting here
            // eventRenderer() {} -> function() {}
            else if (!contents.startsWith('async(') && contents.match(/^(\w+?)\(/)) {
                contents = contents.replace(/^(\w+?)\(/, 'function(');
            }

            return contents;
        }
        if (type === 'class') {
            if (value.toJavaScriptValue) {
                return value.toJavaScriptValue(options);
            }

            return Object.prototype.hasOwnProperty.call(value, '$name') ? value.$name : value.name;
        }
    }

    /**
     * Converts an object into a JavaScript string (not JSON).
     *
     * For example `{ a: 1, b: [2, 3] }` -> `"'{ a: 1, b: [2, 3] }'"`
     *
     * @param {Object} obj
     * @param {Object} [options]
     * @returns {String}
     * @internal
     */
    static toJavaScriptString(obj, options = {}) {
        const
            level      = options.level ?? 0,
            intendSize = 2;

        // Not using template strings to have control over indentation
        return '{\n' +
            Object.keys(obj).map(key =>
                // All properties in an object are indented one step further than the object itself
                ' '.repeat((level + 1) * intendSize) + (key.match(/[- *]/) ? `"${key}"` : key) + `: ${StringHelper.toJavaScriptValue(obj[key], { ...options, level : level + 1 })}`
            ).join(',\n') +
            // Closing brace is indented to same level as the object
            '\n' + ' '.repeat((level) * intendSize) + '}';
    }

    /**
     * Escapes " and \ in CSS attribute selectors, e.g. [data-id="somevalue"]
     *
     * Usage:
     * ```javascript
     * document.querySelector(StringHelper.cssAttributeQuery('data-id', 'id with & \\ chars'))
     * ```
     *
     * @param {String} attr
     * @param {String|Number} value
     * @returns {String}
     */
    static encodeAttributeSelector(attr, value) {
        return `[${attr}="${String(value).replace(/["\\]/g, '\\$&')}"]`;
    }

    //endregion

    //region UUID

    static fakeNodeUUIDIndex = 0;

    /**
     * Generates a UUID. Uses `Crypto.randomUUID()` if available, otherwise generates a random UUID using
     * `Crypto.getRandomValues()`.
     *
     * @returns {String}
     */
    static generateUUID() {
        if (BrowserHelper.supportsRandomUUID) {
            return globalThis.crypto.randomUUID();
        }

        // Node does not have crypto built-in
        if (globalThis.crypto?.getRandomValues) {
            // https://stackoverflow.com/questions/105034/how-do-i-create-a-guid-uuid
            return ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, c =>
                (c ^ globalThis.crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)
            );
        }

        // Node specific code, should never get here outside of node. Not actually a UUID, but should still be unique
        // enough for our purposes, as long as value is not serialized
        return `${Date.now()}-${++StringHelper.fakeNodeUUIDIndex}`;
    }

    //endregion
}

StringHelper.initHtmlEntities();

Helpers.register(StringHelper);
