// Just enough of a browser for the page's modules to run in Node: elements, text and attributes.

class Node {}

class Text extends Node {
  constructor(text) {
    super();
    this.textContent = text;
  }
  get html() {
    return this.textContent;
  }
}

class Element extends Node {
  constructor(tag) {
    super();
    this.tag = tag;
    this.childNodes = [];
    this.attributes = new Map();
    this.dataset = {};
  }
  append(...nodes) {
    this.childNodes.push(...nodes);
  }
  replaceChildren(...nodes) {
    this.childNodes = nodes;
  }
  setAttribute(name, value) {
    this.attributes.set(name, String(value));
  }
  getAttribute(name) {
    return this.attributes.get(name) ?? null;
  }
  addEventListener() {}
  scrollIntoView() {}
  focus() {}
  getBoundingClientRect() {
    return { left: 0, top: 0, bottom: 0, height: 0 };
  }
  get textContent() {
    return this.childNodes.map((n) => n.textContent).join("");
  }
  set textContent(text) {
    this.childNodes = [new Text(String(text))];
  }
  /** Tags and text in a short form, for comparing: <p>text<b>bold</b></p>. */
  get html() {
    return `<${this.tag}>${this.childNodes.map((n) => n.html).join("")}</${this.tag}>`;
  }
  /** All elements below this one with that tag, in order. */
  all(tag) {
    return this.childNodes.flatMap((n) => (n instanceof Element ? [...(n.tag === tag ? [n] : []), ...n.all(tag)] : []));
  }
}

const fixed = new Map(); // the elements of index.html, made when first asked for

export const $ = (selector) => {
  if (!fixed.has(selector)) fixed.set(selector, new Element("div"));
  return fixed.get(selector);
};

Object.assign(globalThis, {
  Node,
  document: {
    createElement: (tag) => new Element(tag),
    createElementNS: (_, tag) => new Element(tag),
    createTextNode: (text) => new Text(text),
    querySelector: $,
    querySelectorAll: () => [],
    getElementById: (id) => (/^m\d+$/.test(id) ? null : $(`#${id}`)), // no message rows, see all()
  },
  localStorage: { getItem: () => null, setItem() {} },
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  requestAnimationFrame: () => 0,
});
