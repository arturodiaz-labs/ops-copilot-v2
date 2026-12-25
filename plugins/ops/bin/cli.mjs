import{createRequire}from'node:module';const require=createRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target2) => (target2 = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target2, "default", { value: mod, enumerable: true }) : target2,
  mod
));

// node_modules/yaml/dist/nodes/identity.js
var require_identity = __commonJS({
  "node_modules/yaml/dist/nodes/identity.js"(exports) {
    "use strict";
    var ALIAS = /* @__PURE__ */ Symbol.for("yaml.alias");
    var DOC = /* @__PURE__ */ Symbol.for("yaml.document");
    var MAP = /* @__PURE__ */ Symbol.for("yaml.map");
    var PAIR = /* @__PURE__ */ Symbol.for("yaml.pair");
    var SCALAR = /* @__PURE__ */ Symbol.for("yaml.scalar");
    var SEQ = /* @__PURE__ */ Symbol.for("yaml.seq");
    var NODE_TYPE = /* @__PURE__ */ Symbol.for("yaml.node.type");
    var isAlias = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === ALIAS;
    var isDocument = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === DOC;
    var isMap = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === MAP;
    var isPair = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === PAIR;
    var isScalar = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SCALAR;
    var isSeq = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SEQ;
    function isCollection(node) {
      if (node && typeof node === "object")
        switch (node[NODE_TYPE]) {
          case MAP:
          case SEQ:
            return true;
        }
      return false;
    }
    function isNode(node) {
      if (node && typeof node === "object")
        switch (node[NODE_TYPE]) {
          case ALIAS:
          case MAP:
          case SCALAR:
          case SEQ:
            return true;
        }
      return false;
    }
    var hasAnchor = (node) => (isScalar(node) || isCollection(node)) && !!node.anchor;
    exports.ALIAS = ALIAS;
    exports.DOC = DOC;
    exports.MAP = MAP;
    exports.NODE_TYPE = NODE_TYPE;
    exports.PAIR = PAIR;
    exports.SCALAR = SCALAR;
    exports.SEQ = SEQ;
    exports.hasAnchor = hasAnchor;
    exports.isAlias = isAlias;
    exports.isCollection = isCollection;
    exports.isDocument = isDocument;
    exports.isMap = isMap;
    exports.isNode = isNode;
    exports.isPair = isPair;
    exports.isScalar = isScalar;
    exports.isSeq = isSeq;
  }
});

// node_modules/yaml/dist/visit.js
var require_visit = __commonJS({
  "node_modules/yaml/dist/visit.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var BREAK = /* @__PURE__ */ Symbol("break visit");
    var SKIP = /* @__PURE__ */ Symbol("skip children");
    var REMOVE = /* @__PURE__ */ Symbol("remove node");
    function visit(node, visitor) {
      const visitor_ = initVisitor(visitor);
      if (identity2.isDocument(node)) {
        const cd = visit_(null, node.contents, visitor_, Object.freeze([node]));
        if (cd === REMOVE)
          node.contents = null;
      } else
        visit_(null, node, visitor_, Object.freeze([]));
    }
    visit.BREAK = BREAK;
    visit.SKIP = SKIP;
    visit.REMOVE = REMOVE;
    function visit_(key, node, visitor, path) {
      const ctrl = callVisitor(key, node, visitor, path);
      if (identity2.isNode(ctrl) || identity2.isPair(ctrl)) {
        replaceNode(key, path, ctrl);
        return visit_(key, ctrl, visitor, path);
      }
      if (typeof ctrl !== "symbol") {
        if (identity2.isCollection(node)) {
          path = Object.freeze(path.concat(node));
          for (let i = 0; i < node.items.length; ++i) {
            const ci = visit_(i, node.items[i], visitor, path);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              node.items.splice(i, 1);
              i -= 1;
            }
          }
        } else if (identity2.isPair(node)) {
          path = Object.freeze(path.concat(node));
          const ck = visit_("key", node.key, visitor, path);
          if (ck === BREAK)
            return BREAK;
          else if (ck === REMOVE)
            node.key = null;
          const cv = visit_("value", node.value, visitor, path);
          if (cv === BREAK)
            return BREAK;
          else if (cv === REMOVE)
            node.value = null;
        }
      }
      return ctrl;
    }
    async function visitAsync(node, visitor) {
      const visitor_ = initVisitor(visitor);
      if (identity2.isDocument(node)) {
        const cd = await visitAsync_(null, node.contents, visitor_, Object.freeze([node]));
        if (cd === REMOVE)
          node.contents = null;
      } else
        await visitAsync_(null, node, visitor_, Object.freeze([]));
    }
    visitAsync.BREAK = BREAK;
    visitAsync.SKIP = SKIP;
    visitAsync.REMOVE = REMOVE;
    async function visitAsync_(key, node, visitor, path) {
      const ctrl = await callVisitor(key, node, visitor, path);
      if (identity2.isNode(ctrl) || identity2.isPair(ctrl)) {
        replaceNode(key, path, ctrl);
        return visitAsync_(key, ctrl, visitor, path);
      }
      if (typeof ctrl !== "symbol") {
        if (identity2.isCollection(node)) {
          path = Object.freeze(path.concat(node));
          for (let i = 0; i < node.items.length; ++i) {
            const ci = await visitAsync_(i, node.items[i], visitor, path);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              node.items.splice(i, 1);
              i -= 1;
            }
          }
        } else if (identity2.isPair(node)) {
          path = Object.freeze(path.concat(node));
          const ck = await visitAsync_("key", node.key, visitor, path);
          if (ck === BREAK)
            return BREAK;
          else if (ck === REMOVE)
            node.key = null;
          const cv = await visitAsync_("value", node.value, visitor, path);
          if (cv === BREAK)
            return BREAK;
          else if (cv === REMOVE)
            node.value = null;
        }
      }
      return ctrl;
    }
    function initVisitor(visitor) {
      if (typeof visitor === "object" && (visitor.Collection || visitor.Node || visitor.Value)) {
        return Object.assign({
          Alias: visitor.Node,
          Map: visitor.Node,
          Scalar: visitor.Node,
          Seq: visitor.Node
        }, visitor.Value && {
          Map: visitor.Value,
          Scalar: visitor.Value,
          Seq: visitor.Value
        }, visitor.Collection && {
          Map: visitor.Collection,
          Seq: visitor.Collection
        }, visitor);
      }
      return visitor;
    }
    function callVisitor(key, node, visitor, path) {
      if (typeof visitor === "function")
        return visitor(key, node, path);
      if (identity2.isMap(node))
        return visitor.Map?.(key, node, path);
      if (identity2.isSeq(node))
        return visitor.Seq?.(key, node, path);
      if (identity2.isPair(node))
        return visitor.Pair?.(key, node, path);
      if (identity2.isScalar(node))
        return visitor.Scalar?.(key, node, path);
      if (identity2.isAlias(node))
        return visitor.Alias?.(key, node, path);
      return void 0;
    }
    function replaceNode(key, path, node) {
      const parent = path[path.length - 1];
      if (identity2.isCollection(parent)) {
        parent.items[key] = node;
      } else if (identity2.isPair(parent)) {
        if (key === "key")
          parent.key = node;
        else
          parent.value = node;
      } else if (identity2.isDocument(parent)) {
        parent.contents = node;
      } else {
        const pt = identity2.isAlias(parent) ? "alias" : "scalar";
        throw new Error(`Cannot replace node with ${pt} parent`);
      }
    }
    exports.visit = visit;
    exports.visitAsync = visitAsync;
  }
});

// node_modules/yaml/dist/doc/directives.js
var require_directives = __commonJS({
  "node_modules/yaml/dist/doc/directives.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var visit = require_visit();
    var escapeChars = {
      "!": "%21",
      ",": "%2C",
      "[": "%5B",
      "]": "%5D",
      "{": "%7B",
      "}": "%7D"
    };
    var escapeTagName = (tn) => tn.replace(/[!,[\]{}]/g, (ch) => escapeChars[ch]);
    var Directives = class _Directives {
      constructor(yaml, tags) {
        this.docStart = null;
        this.docEnd = false;
        this.yaml = Object.assign({}, _Directives.defaultYaml, yaml);
        this.tags = Object.assign({}, _Directives.defaultTags, tags);
      }
      clone() {
        const copy = new _Directives(this.yaml, this.tags);
        copy.docStart = this.docStart;
        return copy;
      }
      /**
       * During parsing, get a Directives instance for the current document and
       * update the stream state according to the current version's spec.
       */
      atDocument() {
        const res = new _Directives(this.yaml, this.tags);
        switch (this.yaml.version) {
          case "1.1":
            this.atNextDocument = true;
            break;
          case "1.2":
            this.atNextDocument = false;
            this.yaml = {
              explicit: _Directives.defaultYaml.explicit,
              version: "1.2"
            };
            this.tags = Object.assign({}, _Directives.defaultTags);
            break;
        }
        return res;
      }
      /**
       * @param onError - May be called even if the action was successful
       * @returns `true` on success
       */
      add(line2, onError) {
        if (this.atNextDocument) {
          this.yaml = { explicit: _Directives.defaultYaml.explicit, version: "1.1" };
          this.tags = Object.assign({}, _Directives.defaultTags);
          this.atNextDocument = false;
        }
        const parts = line2.trim().split(/[ \t]+/);
        const name2 = parts.shift();
        switch (name2) {
          case "%TAG": {
            if (parts.length !== 2) {
              onError(0, "%TAG directive should contain exactly two parts");
              if (parts.length < 2)
                return false;
            }
            const [handle, prefix2] = parts;
            this.tags[handle] = prefix2;
            return true;
          }
          case "%YAML": {
            this.yaml.explicit = true;
            if (parts.length !== 1) {
              onError(0, "%YAML directive should contain exactly one part");
              return false;
            }
            const [version] = parts;
            if (version === "1.1" || version === "1.2") {
              this.yaml.version = version;
              return true;
            } else {
              const isValid = /^\d+\.\d+$/.test(version);
              onError(6, `Unsupported YAML version ${version}`, isValid);
              return false;
            }
          }
          default:
            onError(0, `Unknown directive ${name2}`, true);
            return false;
        }
      }
      /**
       * Resolves a tag, matching handles to those defined in %TAG directives.
       *
       * @returns Resolved tag, which may also be the non-specific tag `'!'` or a
       *   `'!local'` tag, or `null` if unresolvable.
       */
      tagName(source2, onError) {
        if (source2 === "!")
          return "!";
        if (source2[0] !== "!") {
          onError(`Not a valid tag: ${source2}`);
          return null;
        }
        if (source2[1] === "<") {
          const verbatim = source2.slice(2, -1);
          if (verbatim === "!" || verbatim === "!!") {
            onError(`Verbatim tags aren't resolved, so ${source2} is invalid.`);
            return null;
          }
          if (source2[source2.length - 1] !== ">")
            onError("Verbatim tags must end with a >");
          return verbatim;
        }
        const [, handle, suffix] = source2.match(/^(.*!)([^!]*)$/s);
        if (!suffix)
          onError(`The ${source2} tag has no suffix`);
        const prefix2 = this.tags[handle];
        if (prefix2) {
          try {
            return prefix2 + decodeURIComponent(suffix);
          } catch (error) {
            onError(String(error));
            return null;
          }
        }
        if (handle === "!")
          return source2;
        onError(`Could not resolve tag: ${source2}`);
        return null;
      }
      /**
       * Given a fully resolved tag, returns its printable string form,
       * taking into account current tag prefixes and defaults.
       */
      tagString(tag) {
        for (const [handle, prefix2] of Object.entries(this.tags)) {
          if (tag.startsWith(prefix2))
            return handle + escapeTagName(tag.substring(prefix2.length));
        }
        return tag[0] === "!" ? tag : `!<${tag}>`;
      }
      toString(doc) {
        const lines2 = this.yaml.explicit ? [`%YAML ${this.yaml.version || "1.2"}`] : [];
        const tagEntries = Object.entries(this.tags);
        let tagNames;
        if (doc && tagEntries.length > 0 && identity2.isNode(doc.contents)) {
          const tags = {};
          visit.visit(doc.contents, (_key, node) => {
            if (identity2.isNode(node) && node.tag)
              tags[node.tag] = true;
          });
          tagNames = Object.keys(tags);
        } else
          tagNames = [];
        for (const [handle, prefix2] of tagEntries) {
          if (handle === "!!" && prefix2 === "tag:yaml.org,2002:")
            continue;
          if (!doc || tagNames.some((tn) => tn.startsWith(prefix2)))
            lines2.push(`%TAG ${handle} ${prefix2}`);
        }
        return lines2.join("\n");
      }
    };
    Directives.defaultYaml = { explicit: false, version: "1.2" };
    Directives.defaultTags = { "!!": "tag:yaml.org,2002:" };
    exports.Directives = Directives;
  }
});

// node_modules/yaml/dist/doc/anchors.js
var require_anchors = __commonJS({
  "node_modules/yaml/dist/doc/anchors.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var visit = require_visit();
    function anchorIsValid(anchor) {
      if (/[\x00-\x19\s,[\]{}]/.test(anchor)) {
        const sa = JSON.stringify(anchor);
        const msg = `Anchor must not contain whitespace or control characters: ${sa}`;
        throw new Error(msg);
      }
      return true;
    }
    function anchorNames(root5) {
      const anchors = /* @__PURE__ */ new Set();
      visit.visit(root5, {
        Value(_key, node) {
          if (node.anchor)
            anchors.add(node.anchor);
        }
      });
      return anchors;
    }
    function findNewAnchor(prefix2, exclude) {
      for (let i = 1; true; ++i) {
        const name2 = `${prefix2}${i}`;
        if (!exclude.has(name2))
          return name2;
      }
    }
    function createNodeAnchors(doc, prefix2) {
      const aliasObjects = [];
      const sourceObjects = /* @__PURE__ */ new Map();
      let prevAnchors = null;
      return {
        onAnchor: (source2) => {
          aliasObjects.push(source2);
          prevAnchors ?? (prevAnchors = anchorNames(doc));
          const anchor = findNewAnchor(prefix2, prevAnchors);
          prevAnchors.add(anchor);
          return anchor;
        },
        /**
         * With circular references, the source node is only resolved after all
         * of its child nodes are. This is why anchors are set only after all of
         * the nodes have been created.
         */
        setAnchors: () => {
          for (const source2 of aliasObjects) {
            const ref = sourceObjects.get(source2);
            if (typeof ref === "object" && ref.anchor && (identity2.isScalar(ref.node) || identity2.isCollection(ref.node))) {
              ref.node.anchor = ref.anchor;
            } else {
              const error = new Error("Failed to resolve repeated object (this should not happen)");
              error.source = source2;
              throw error;
            }
          }
        },
        sourceObjects
      };
    }
    exports.anchorIsValid = anchorIsValid;
    exports.anchorNames = anchorNames;
    exports.createNodeAnchors = createNodeAnchors;
    exports.findNewAnchor = findNewAnchor;
  }
});

// node_modules/yaml/dist/doc/applyReviver.js
var require_applyReviver = __commonJS({
  "node_modules/yaml/dist/doc/applyReviver.js"(exports) {
    "use strict";
    function applyReviver(reviver, obj, key, val) {
      if (val && typeof val === "object") {
        if (Array.isArray(val)) {
          for (let i = 0, len = val.length; i < len; ++i) {
            const v0 = val[i];
            const v1 = applyReviver(reviver, val, String(i), v0);
            if (v1 === void 0)
              delete val[i];
            else if (v1 !== v0)
              val[i] = v1;
          }
        } else if (val instanceof Map) {
          for (const k of Array.from(val.keys())) {
            const v0 = val.get(k);
            const v1 = applyReviver(reviver, val, k, v0);
            if (v1 === void 0)
              val.delete(k);
            else if (v1 !== v0)
              val.set(k, v1);
          }
        } else if (val instanceof Set) {
          for (const v0 of Array.from(val)) {
            const v1 = applyReviver(reviver, val, v0, v0);
            if (v1 === void 0)
              val.delete(v0);
            else if (v1 !== v0) {
              val.delete(v0);
              val.add(v1);
            }
          }
        } else {
          for (const [k, v0] of Object.entries(val)) {
            const v1 = applyReviver(reviver, val, k, v0);
            if (v1 === void 0)
              delete val[k];
            else if (v1 !== v0)
              val[k] = v1;
          }
        }
      }
      return reviver.call(obj, key, val);
    }
    exports.applyReviver = applyReviver;
  }
});

// node_modules/yaml/dist/nodes/toJS.js
var require_toJS = __commonJS({
  "node_modules/yaml/dist/nodes/toJS.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    function toJS(value, arg, ctx) {
      if (Array.isArray(value))
        return value.map((v, i) => toJS(v, String(i), ctx));
      if (value && typeof value.toJSON === "function") {
        if (!ctx || !identity2.hasAnchor(value))
          return value.toJSON(arg, ctx);
        const data = { aliasCount: 0, count: 1, res: void 0 };
        ctx.anchors.set(value, data);
        ctx.onCreate = (res2) => {
          data.res = res2;
          delete ctx.onCreate;
        };
        const res = value.toJSON(arg, ctx);
        if (ctx.onCreate)
          ctx.onCreate(res);
        return res;
      }
      if (typeof value === "bigint" && !ctx?.keep)
        return Number(value);
      return value;
    }
    exports.toJS = toJS;
  }
});

// node_modules/yaml/dist/nodes/Node.js
var require_Node = __commonJS({
  "node_modules/yaml/dist/nodes/Node.js"(exports) {
    "use strict";
    var applyReviver = require_applyReviver();
    var identity2 = require_identity();
    var toJS = require_toJS();
    var NodeBase = class {
      constructor(type) {
        Object.defineProperty(this, identity2.NODE_TYPE, { value: type });
      }
      /** Create a copy of this node.  */
      clone() {
        const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /** A plain JavaScript representation of this node. */
      toJS(doc, { mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        if (!identity2.isDocument(doc))
          throw new TypeError("A document argument is required");
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc,
          keep: true,
          mapAsMap: mapAsMap === true,
          mapKeyWarned: false,
          maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
        };
        const res = toJS.toJS(this, "", ctx);
        if (typeof onAnchor === "function")
          for (const { count, res: res2 } of ctx.anchors.values())
            onAnchor(res2, count);
        return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
      }
    };
    exports.NodeBase = NodeBase;
  }
});

// node_modules/yaml/dist/nodes/Alias.js
var require_Alias = __commonJS({
  "node_modules/yaml/dist/nodes/Alias.js"(exports) {
    "use strict";
    var anchors = require_anchors();
    var visit = require_visit();
    var identity2 = require_identity();
    var Node = require_Node();
    var toJS = require_toJS();
    var Alias = class extends Node.NodeBase {
      constructor(source2) {
        super(identity2.ALIAS);
        this.source = source2;
        Object.defineProperty(this, "tag", {
          set() {
            throw new Error("Alias nodes cannot have tags");
          }
        });
      }
      /**
       * Resolve the value of this alias within `doc`, finding the last
       * instance of the `source` anchor before this node.
       */
      resolve(doc, ctx) {
        if (ctx?.maxAliasCount === 0)
          throw new ReferenceError("Alias resolution is disabled");
        let nodes;
        if (ctx?.aliasResolveCache) {
          nodes = ctx.aliasResolveCache;
        } else {
          nodes = [];
          visit.visit(doc, {
            Node: (_key, node) => {
              if (identity2.isAlias(node) || identity2.hasAnchor(node))
                nodes.push(node);
            }
          });
          if (ctx)
            ctx.aliasResolveCache = nodes;
        }
        let found = void 0;
        for (const node of nodes) {
          if (node === this)
            break;
          if (node.anchor === this.source)
            found = node;
        }
        if (found && ctx) {
          const { anchors: anchors2, doc: doc2, maxAliasCount } = ctx;
          let data = anchors2.get(found);
          if (!data) {
            toJS.toJS(found, null, ctx);
            data = anchors2.get(found);
          }
          if (data?.res === void 0) {
            const msg = "This should not happen: Alias anchor was not resolved?";
            throw new ReferenceError(msg);
          }
          if (maxAliasCount >= 0) {
            data.count += 1;
            if (data.aliasCount === 0)
              data.aliasCount = getAliasCount(doc2, found, anchors2);
            if (data.count * data.aliasCount > maxAliasCount) {
              const msg = "Excessive alias count indicates a resource exhaustion attack";
              throw new ReferenceError(msg);
            }
          }
        }
        return found;
      }
      toJSON(_arg, ctx) {
        if (!ctx)
          return { source: this.source };
        const source2 = this.resolve(ctx.doc, ctx);
        if (!source2) {
          const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
          throw new ReferenceError(msg);
        }
        return ctx.anchors.get(source2).res;
      }
      toString(ctx, _onComment, _onChompKeep) {
        const src = `*${this.source}`;
        if (ctx) {
          anchors.anchorIsValid(this.source);
          if (ctx.options.verifyAliasOrder && !ctx.anchors.has(this.source)) {
            const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
            throw new Error(msg);
          }
          if (ctx.implicitKey)
            return `${src} `;
        }
        return src;
      }
    };
    function getAliasCount(doc, node, anchors2) {
      if (identity2.isAlias(node)) {
        const source2 = node.resolve(doc);
        const anchor = anchors2 && source2 && anchors2.get(source2);
        return anchor ? anchor.count * anchor.aliasCount : 0;
      } else if (identity2.isCollection(node)) {
        let count = 0;
        for (const item of node.items) {
          const c = getAliasCount(doc, item, anchors2);
          if (c > count)
            count = c;
        }
        return count;
      } else if (identity2.isPair(node)) {
        const kc = getAliasCount(doc, node.key, anchors2);
        const vc = getAliasCount(doc, node.value, anchors2);
        return Math.max(kc, vc);
      }
      return 1;
    }
    exports.Alias = Alias;
  }
});

// node_modules/yaml/dist/nodes/Scalar.js
var require_Scalar = __commonJS({
  "node_modules/yaml/dist/nodes/Scalar.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var Node = require_Node();
    var toJS = require_toJS();
    var isScalarValue = (value) => !value || typeof value !== "function" && typeof value !== "object";
    var Scalar = class extends Node.NodeBase {
      constructor(value) {
        super(identity2.SCALAR);
        this.value = value;
      }
      toJSON(arg, ctx) {
        return ctx?.keep ? this.value : toJS.toJS(this.value, arg, ctx);
      }
      toString() {
        return String(this.value);
      }
    };
    Scalar.BLOCK_FOLDED = "BLOCK_FOLDED";
    Scalar.BLOCK_LITERAL = "BLOCK_LITERAL";
    Scalar.PLAIN = "PLAIN";
    Scalar.QUOTE_DOUBLE = "QUOTE_DOUBLE";
    Scalar.QUOTE_SINGLE = "QUOTE_SINGLE";
    exports.Scalar = Scalar;
    exports.isScalarValue = isScalarValue;
  }
});

// node_modules/yaml/dist/doc/createNode.js
var require_createNode = __commonJS({
  "node_modules/yaml/dist/doc/createNode.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var identity2 = require_identity();
    var Scalar = require_Scalar();
    var defaultTagPrefix = "tag:yaml.org,2002:";
    function findTagObject(value, tagName, tags) {
      if (tagName) {
        const match = tags.filter((t) => t.tag === tagName);
        const tagObj = match.find((t) => !t.format) ?? match[0];
        if (!tagObj)
          throw new Error(`Tag ${tagName} not found`);
        return tagObj;
      }
      return tags.find((t) => t.identify?.(value) && !t.format);
    }
    function createNode(value, tagName, ctx) {
      if (identity2.isDocument(value))
        value = value.contents;
      if (identity2.isNode(value))
        return value;
      if (identity2.isPair(value)) {
        const map = ctx.schema[identity2.MAP].createNode?.(ctx.schema, null, ctx);
        map.items.push(value);
        return map;
      }
      if (value instanceof String || value instanceof Number || value instanceof Boolean || typeof BigInt !== "undefined" && value instanceof BigInt) {
        value = value.valueOf();
      }
      const { aliasDuplicateObjects, onAnchor, onTagObj, schema, sourceObjects } = ctx;
      let ref = void 0;
      if (aliasDuplicateObjects && value && typeof value === "object") {
        ref = sourceObjects.get(value);
        if (ref) {
          ref.anchor ?? (ref.anchor = onAnchor(value));
          return new Alias.Alias(ref.anchor);
        } else {
          ref = { anchor: null, node: null };
          sourceObjects.set(value, ref);
        }
      }
      if (tagName?.startsWith("!!"))
        tagName = defaultTagPrefix + tagName.slice(2);
      let tagObj = findTagObject(value, tagName, schema.tags);
      if (!tagObj) {
        if (value && typeof value.toJSON === "function") {
          value = value.toJSON();
        }
        if (!value || typeof value !== "object") {
          const node2 = new Scalar.Scalar(value);
          if (ref)
            ref.node = node2;
          return node2;
        }
        tagObj = value instanceof Map ? schema[identity2.MAP] : Symbol.iterator in Object(value) ? schema[identity2.SEQ] : schema[identity2.MAP];
      }
      if (onTagObj) {
        onTagObj(tagObj);
        delete ctx.onTagObj;
      }
      const node = tagObj?.createNode ? tagObj.createNode(ctx.schema, value, ctx) : typeof tagObj?.nodeClass?.from === "function" ? tagObj.nodeClass.from(ctx.schema, value, ctx) : new Scalar.Scalar(value);
      if (tagName)
        node.tag = tagName;
      else if (!tagObj.default)
        node.tag = tagObj.tag;
      if (ref)
        ref.node = node;
      return node;
    }
    exports.createNode = createNode;
  }
});

// node_modules/yaml/dist/nodes/Collection.js
var require_Collection = __commonJS({
  "node_modules/yaml/dist/nodes/Collection.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var identity2 = require_identity();
    var Node = require_Node();
    function collectionFromPath(schema, path, value) {
      let v = value;
      for (let i = path.length - 1; i >= 0; --i) {
        const k = path[i];
        if (typeof k === "number" && Number.isInteger(k) && k >= 0) {
          const a = [];
          a[k] = v;
          v = a;
        } else {
          v = /* @__PURE__ */ new Map([[k, v]]);
        }
      }
      return createNode.createNode(v, void 0, {
        aliasDuplicateObjects: false,
        keepUndefined: false,
        onAnchor: () => {
          throw new Error("This should not happen, please report a bug.");
        },
        schema,
        sourceObjects: /* @__PURE__ */ new Map()
      });
    }
    var isEmptyPath = (path) => path == null || typeof path === "object" && !!path[Symbol.iterator]().next().done;
    var Collection = class extends Node.NodeBase {
      constructor(type, schema) {
        super(type);
        Object.defineProperty(this, "schema", {
          value: schema,
          configurable: true,
          enumerable: false,
          writable: true
        });
      }
      /**
       * Create a copy of this collection.
       *
       * @param schema - If defined, overwrites the original's schema
       */
      clone(schema) {
        const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
        if (schema)
          copy.schema = schema;
        copy.items = copy.items.map((it) => identity2.isNode(it) || identity2.isPair(it) ? it.clone(schema) : it);
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /**
       * Adds a value to the collection. For `!!map` and `!!omap` the value must
       * be a Pair instance or a `{ key, value }` object, which may not have a key
       * that already exists in the map.
       */
      addIn(path, value) {
        if (isEmptyPath(path))
          this.add(value);
        else {
          const [key, ...rest] = path;
          const node = this.get(key, true);
          if (identity2.isCollection(node))
            node.addIn(rest, value);
          else if (node === void 0 && this.schema)
            this.set(key, collectionFromPath(this.schema, rest, value));
          else
            throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
        }
      }
      /**
       * Removes a value from the collection.
       * @returns `true` if the item was found and removed.
       */
      deleteIn(path) {
        const [key, ...rest] = path;
        if (rest.length === 0)
          return this.delete(key);
        const node = this.get(key, true);
        if (identity2.isCollection(node))
          return node.deleteIn(rest);
        else
          throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
      }
      /**
       * Returns item at `key`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      getIn(path, keepScalar) {
        const [key, ...rest] = path;
        const node = this.get(key, true);
        if (rest.length === 0)
          return !keepScalar && identity2.isScalar(node) ? node.value : node;
        else
          return identity2.isCollection(node) ? node.getIn(rest, keepScalar) : void 0;
      }
      hasAllNullValues(allowScalar) {
        return this.items.every((node) => {
          if (!identity2.isPair(node))
            return false;
          const n3 = node.value;
          return n3 == null || allowScalar && identity2.isScalar(n3) && n3.value == null && !n3.commentBefore && !n3.comment && !n3.tag;
        });
      }
      /**
       * Checks if the collection includes a value with the key `key`.
       */
      hasIn(path) {
        const [key, ...rest] = path;
        if (rest.length === 0)
          return this.has(key);
        const node = this.get(key, true);
        return identity2.isCollection(node) ? node.hasIn(rest) : false;
      }
      /**
       * Sets a value in this collection. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      setIn(path, value) {
        const [key, ...rest] = path;
        if (rest.length === 0) {
          this.set(key, value);
        } else {
          const node = this.get(key, true);
          if (identity2.isCollection(node))
            node.setIn(rest, value);
          else if (node === void 0 && this.schema)
            this.set(key, collectionFromPath(this.schema, rest, value));
          else
            throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
        }
      }
    };
    exports.Collection = Collection;
    exports.collectionFromPath = collectionFromPath;
    exports.isEmptyPath = isEmptyPath;
  }
});

// node_modules/yaml/dist/stringify/stringifyComment.js
var require_stringifyComment = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyComment.js"(exports) {
    "use strict";
    var stringifyComment = (str) => str.replace(/^(?!$)(?: $)?/gm, "#");
    function indentComment(comment, indent) {
      if (/^\n+$/.test(comment))
        return comment.substring(1);
      return indent ? comment.replace(/^(?! *$)/gm, indent) : comment;
    }
    var lineComment = (str, indent, comment) => str.endsWith("\n") ? indentComment(comment, indent) : comment.includes("\n") ? "\n" + indentComment(comment, indent) : (str.endsWith(" ") ? "" : " ") + comment;
    exports.indentComment = indentComment;
    exports.lineComment = lineComment;
    exports.stringifyComment = stringifyComment;
  }
});

// node_modules/yaml/dist/stringify/foldFlowLines.js
var require_foldFlowLines = __commonJS({
  "node_modules/yaml/dist/stringify/foldFlowLines.js"(exports) {
    "use strict";
    var FOLD_FLOW = "flow";
    var FOLD_BLOCK = "block";
    var FOLD_QUOTED = "quoted";
    function foldFlowLines(text3, indent, mode = "flow", { indentAtStart, lineWidth = 80, minContentWidth = 20, onFold, onOverflow } = {}) {
      if (!lineWidth || lineWidth < 0)
        return text3;
      if (lineWidth < minContentWidth)
        minContentWidth = 0;
      const endStep = Math.max(1 + minContentWidth, 1 + lineWidth - indent.length);
      if (text3.length <= endStep)
        return text3;
      const folds = [];
      const escapedFolds = {};
      let end = lineWidth - indent.length;
      if (typeof indentAtStart === "number") {
        if (indentAtStart > lineWidth - Math.max(2, minContentWidth))
          folds.push(0);
        else
          end = lineWidth - indentAtStart;
      }
      let split = void 0;
      let prev = void 0;
      let overflow = false;
      let i = -1;
      let escStart = -1;
      let escEnd = -1;
      if (mode === FOLD_BLOCK) {
        i = consumeMoreIndentedLines(text3, i, indent.length);
        if (i !== -1)
          end = i + endStep;
      }
      for (let ch; ch = text3[i += 1]; ) {
        if (mode === FOLD_QUOTED && ch === "\\") {
          escStart = i;
          switch (text3[i + 1]) {
            case "x":
              i += 3;
              break;
            case "u":
              i += 5;
              break;
            case "U":
              i += 9;
              break;
            default:
              i += 1;
          }
          escEnd = i;
        }
        if (ch === "\n") {
          if (mode === FOLD_BLOCK)
            i = consumeMoreIndentedLines(text3, i, indent.length);
          end = i + indent.length + endStep;
          split = void 0;
        } else {
          if (ch === " " && prev && prev !== " " && prev !== "\n" && prev !== "	") {
            const next = text3[i + 1];
            if (next && next !== " " && next !== "\n" && next !== "	")
              split = i;
          }
          if (i >= end) {
            if (split) {
              folds.push(split);
              end = split + endStep;
              split = void 0;
            } else if (mode === FOLD_QUOTED) {
              while (prev === " " || prev === "	") {
                prev = ch;
                ch = text3[i += 1];
                overflow = true;
              }
              const j = i > escEnd + 1 ? i - 2 : escStart - 1;
              if (escapedFolds[j])
                return text3;
              folds.push(j);
              escapedFolds[j] = true;
              end = j + endStep;
              split = void 0;
            } else {
              overflow = true;
            }
          }
        }
        prev = ch;
      }
      if (overflow && onOverflow)
        onOverflow();
      if (folds.length === 0)
        return text3;
      if (onFold)
        onFold();
      let res = text3.slice(0, folds[0]);
      for (let i2 = 0; i2 < folds.length; ++i2) {
        const fold2 = folds[i2];
        const end2 = folds[i2 + 1] || text3.length;
        if (fold2 === 0)
          res = `
${indent}${text3.slice(0, end2)}`;
        else {
          if (mode === FOLD_QUOTED && escapedFolds[fold2])
            res += `${text3[fold2]}\\`;
          res += `
${indent}${text3.slice(fold2 + 1, end2)}`;
        }
      }
      return res;
    }
    function consumeMoreIndentedLines(text3, i, indent) {
      let end = i;
      let start = i + 1;
      let ch = text3[start];
      while (ch === " " || ch === "	") {
        if (i < start + indent) {
          ch = text3[++i];
        } else {
          do {
            ch = text3[++i];
          } while (ch && ch !== "\n");
          end = i;
          start = i + 1;
          ch = text3[start];
        }
      }
      return end;
    }
    exports.FOLD_BLOCK = FOLD_BLOCK;
    exports.FOLD_FLOW = FOLD_FLOW;
    exports.FOLD_QUOTED = FOLD_QUOTED;
    exports.foldFlowLines = foldFlowLines;
  }
});

// node_modules/yaml/dist/stringify/stringifyString.js
var require_stringifyString = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyString.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var foldFlowLines = require_foldFlowLines();
    var getFoldOptions = (ctx, isBlock) => ({
      indentAtStart: isBlock ? ctx.indent.length : ctx.indentAtStart,
      lineWidth: ctx.options.lineWidth,
      minContentWidth: ctx.options.minContentWidth
    });
    var containsDocumentMarker = (str) => /^(%|---|\.\.\.)/m.test(str);
    function lineLengthOverLimit(str, lineWidth, indentLength) {
      if (!lineWidth || lineWidth < 0)
        return false;
      const limit = lineWidth - indentLength;
      const strLen = str.length;
      if (strLen <= limit)
        return false;
      for (let i = 0, start = 0; i < strLen; ++i) {
        if (str[i] === "\n") {
          if (i - start > limit)
            return true;
          start = i + 1;
          if (strLen - start <= limit)
            return false;
        }
      }
      return true;
    }
    function doubleQuotedString(value, ctx) {
      const json = JSON.stringify(value);
      if (ctx.options.doubleQuotedAsJSON)
        return json;
      const { implicitKey } = ctx;
      const minMultiLineLength = ctx.options.doubleQuotedMinMultiLineLength;
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      let str = "";
      let start = 0;
      for (let i = 0, ch = json[i]; ch; ch = json[++i]) {
        if (ch === " " && json[i + 1] === "\\" && json[i + 2] === "n") {
          str += json.slice(start, i) + "\\ ";
          i += 1;
          start = i;
          ch = "\\";
        }
        if (ch === "\\")
          switch (json[i + 1]) {
            case "u":
              {
                str += json.slice(start, i);
                const code2 = json.substr(i + 2, 4);
                switch (code2) {
                  case "0000":
                    str += "\\0";
                    break;
                  case "0007":
                    str += "\\a";
                    break;
                  case "000b":
                    str += "\\v";
                    break;
                  case "001b":
                    str += "\\e";
                    break;
                  case "0085":
                    str += "\\N";
                    break;
                  case "00a0":
                    str += "\\_";
                    break;
                  case "2028":
                    str += "\\L";
                    break;
                  case "2029":
                    str += "\\P";
                    break;
                  default:
                    if (code2.substr(0, 2) === "00")
                      str += "\\x" + code2.substr(2);
                    else
                      str += json.substr(i, 6);
                }
                i += 5;
                start = i + 1;
              }
              break;
            case "n":
              if (implicitKey || json[i + 2] === '"' || json.length < minMultiLineLength) {
                i += 1;
              } else {
                str += json.slice(start, i) + "\n\n";
                while (json[i + 2] === "\\" && json[i + 3] === "n" && json[i + 4] !== '"') {
                  str += "\n";
                  i += 2;
                }
                str += indent;
                if (json[i + 2] === " ")
                  str += "\\";
                i += 1;
                start = i + 1;
              }
              break;
            default:
              i += 1;
          }
      }
      str = start ? str + json.slice(start) : json;
      return implicitKey ? str : foldFlowLines.foldFlowLines(str, indent, foldFlowLines.FOLD_QUOTED, getFoldOptions(ctx, false));
    }
    function singleQuotedString(value, ctx) {
      if (ctx.options.singleQuote === false || ctx.implicitKey && value.includes("\n") || /[ \t]\n|\n[ \t]/.test(value))
        return doubleQuotedString(value, ctx);
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      const res = "'" + value.replace(/'/g, "''").replace(/\n+/g, `$&
${indent}`) + "'";
      return ctx.implicitKey ? res : foldFlowLines.foldFlowLines(res, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
    }
    function quotedString(value, ctx) {
      const { singleQuote } = ctx.options;
      let qs;
      if (singleQuote === false)
        qs = doubleQuotedString;
      else {
        const hasDouble = value.includes('"');
        const hasSingle = value.includes("'");
        if (hasDouble && !hasSingle)
          qs = singleQuotedString;
        else if (hasSingle && !hasDouble)
          qs = doubleQuotedString;
        else
          qs = singleQuote ? singleQuotedString : doubleQuotedString;
      }
      return qs(value, ctx);
    }
    var blockEndNewlines;
    try {
      blockEndNewlines = new RegExp("(^|(?<!\n))\n+(?!\n|$)", "g");
    } catch {
      blockEndNewlines = /\n+(?!\n|$)/g;
    }
    function blockString({ comment, type, value }, ctx, onComment, onChompKeep) {
      const { blockQuote, commentString, lineWidth } = ctx.options;
      if (!blockQuote || /\n[\t ]+$/.test(value)) {
        return quotedString(value, ctx);
      }
      const indent = ctx.indent || (ctx.forceBlockIndent || containsDocumentMarker(value) ? "  " : "");
      const literal = blockQuote === "literal" ? true : blockQuote === "folded" || type === Scalar.Scalar.BLOCK_FOLDED ? false : type === Scalar.Scalar.BLOCK_LITERAL ? true : !lineLengthOverLimit(value, lineWidth, indent.length);
      if (!value)
        return literal ? "|\n" : ">\n";
      let chomp;
      let endStart;
      for (endStart = value.length; endStart > 0; --endStart) {
        const ch = value[endStart - 1];
        if (ch !== "\n" && ch !== "	" && ch !== " ")
          break;
      }
      let end = value.substring(endStart);
      const endNlPos = end.indexOf("\n");
      if (endNlPos === -1) {
        chomp = "-";
      } else if (value === end || endNlPos !== end.length - 1) {
        chomp = "+";
        if (onChompKeep)
          onChompKeep();
      } else {
        chomp = "";
      }
      if (end) {
        value = value.slice(0, -end.length);
        if (end[end.length - 1] === "\n")
          end = end.slice(0, -1);
        end = end.replace(blockEndNewlines, `$&${indent}`);
      }
      let startWithSpace = false;
      let startEnd;
      let startNlPos = -1;
      for (startEnd = 0; startEnd < value.length; ++startEnd) {
        const ch = value[startEnd];
        if (ch === " ")
          startWithSpace = true;
        else if (ch === "\n")
          startNlPos = startEnd;
        else
          break;
      }
      let start = value.substring(0, startNlPos < startEnd ? startNlPos + 1 : startEnd);
      if (start) {
        value = value.substring(start.length);
        start = start.replace(/\n+/g, `$&${indent}`);
      }
      const indentSize = indent ? "2" : "1";
      let header = (startWithSpace ? indentSize : "") + chomp;
      if (comment) {
        header += " " + commentString(comment.replace(/ ?[\r\n]+/g, " "));
        if (onComment)
          onComment();
      }
      if (!literal) {
        const foldedValue = value.replace(/\n+/g, "\n$&").replace(/(?:^|\n)([\t ].*)(?:([\n\t ]*)\n(?![\n\t ]))?/g, "$1$2").replace(/\n+/g, `$&${indent}`);
        let literalFallback = false;
        const foldOptions = getFoldOptions(ctx, true);
        if (blockQuote !== "folded" && type !== Scalar.Scalar.BLOCK_FOLDED) {
          foldOptions.onOverflow = () => {
            literalFallback = true;
          };
        }
        const body2 = foldFlowLines.foldFlowLines(`${start}${foldedValue}${end}`, indent, foldFlowLines.FOLD_BLOCK, foldOptions);
        if (!literalFallback)
          return `>${header}
${indent}${body2}`;
      }
      value = value.replace(/\n+/g, `$&${indent}`);
      return `|${header}
${indent}${start}${value}${end}`;
    }
    function plainString(item, ctx, onComment, onChompKeep) {
      const { type, value } = item;
      const { actualString, implicitKey, indent, indentStep, inFlow } = ctx;
      if (implicitKey && value.includes("\n") || inFlow && /[[\]{},]/.test(value)) {
        return quotedString(value, ctx);
      }
      if (/^[\n\t ,[\]{}#&*!|>'"%@`]|^[?-]$|^[?-][ \t]|[\n:][ \t]|[ \t]\n|[\n\t ]#|[\n\t :]$/.test(value)) {
        return implicitKey || inFlow || !value.includes("\n") ? quotedString(value, ctx) : blockString(item, ctx, onComment, onChompKeep);
      }
      if (!implicitKey && !inFlow && type !== Scalar.Scalar.PLAIN && value.includes("\n")) {
        return blockString(item, ctx, onComment, onChompKeep);
      }
      if (containsDocumentMarker(value)) {
        if (indent === "") {
          ctx.forceBlockIndent = true;
          return blockString(item, ctx, onComment, onChompKeep);
        } else if (implicitKey && indent === indentStep) {
          return quotedString(value, ctx);
        }
      }
      const str = value.replace(/\n+/g, `$&
${indent}`);
      if (actualString) {
        const test = (tag) => tag.default && tag.tag !== "tag:yaml.org,2002:str" && tag.test?.test(str);
        const { compat, tags } = ctx.doc.schema;
        if (tags.some(test) || compat?.some(test))
          return quotedString(value, ctx);
      }
      return implicitKey ? str : foldFlowLines.foldFlowLines(str, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
    }
    function stringifyString(item, ctx, onComment, onChompKeep) {
      const { implicitKey, inFlow } = ctx;
      const ss = typeof item.value === "string" ? item : Object.assign({}, item, { value: String(item.value) });
      let { type } = item;
      if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
        if (/[\x00-\x08\x0b-\x1f\x7f-\x9f\u{D800}-\u{DFFF}]/u.test(ss.value))
          type = Scalar.Scalar.QUOTE_DOUBLE;
      }
      const _stringify = (_type) => {
        switch (_type) {
          case Scalar.Scalar.BLOCK_FOLDED:
          case Scalar.Scalar.BLOCK_LITERAL:
            return implicitKey || inFlow ? quotedString(ss.value, ctx) : blockString(ss, ctx, onComment, onChompKeep);
          case Scalar.Scalar.QUOTE_DOUBLE:
            return doubleQuotedString(ss.value, ctx);
          case Scalar.Scalar.QUOTE_SINGLE:
            return singleQuotedString(ss.value, ctx);
          case Scalar.Scalar.PLAIN:
            return plainString(ss, ctx, onComment, onChompKeep);
          default:
            return null;
        }
      };
      let res = _stringify(type);
      if (res === null) {
        const { defaultKeyType, defaultStringType } = ctx.options;
        const t = implicitKey && defaultKeyType || defaultStringType;
        res = _stringify(t);
        if (res === null)
          throw new Error(`Unsupported default string type ${t}`);
      }
      return res;
    }
    exports.stringifyString = stringifyString;
  }
});

// node_modules/yaml/dist/stringify/stringify.js
var require_stringify = __commonJS({
  "node_modules/yaml/dist/stringify/stringify.js"(exports) {
    "use strict";
    var anchors = require_anchors();
    var identity2 = require_identity();
    var stringifyComment = require_stringifyComment();
    var stringifyString = require_stringifyString();
    function createStringifyContext(doc, options2) {
      const opt = Object.assign({
        blockQuote: true,
        commentString: stringifyComment.stringifyComment,
        defaultKeyType: null,
        defaultStringType: "PLAIN",
        directives: null,
        doubleQuotedAsJSON: false,
        doubleQuotedMinMultiLineLength: 40,
        falseStr: "false",
        flowCollectionPadding: true,
        indentSeq: true,
        lineWidth: 80,
        minContentWidth: 20,
        nullStr: "null",
        simpleKeys: false,
        singleQuote: null,
        trailingComma: false,
        trueStr: "true",
        verifyAliasOrder: true
      }, doc.schema.toStringOptions, options2);
      let inFlow;
      switch (opt.collectionStyle) {
        case "block":
          inFlow = false;
          break;
        case "flow":
          inFlow = true;
          break;
        default:
          inFlow = null;
      }
      return {
        anchors: /* @__PURE__ */ new Set(),
        doc,
        flowCollectionPadding: opt.flowCollectionPadding ? " " : "",
        indent: "",
        indentStep: typeof opt.indent === "number" ? " ".repeat(opt.indent) : "  ",
        inFlow,
        options: opt
      };
    }
    function getTagObject(tags, item) {
      if (item.tag) {
        const match = tags.filter((t) => t.tag === item.tag);
        if (match.length > 0)
          return match.find((t) => t.format === item.format) ?? match[0];
      }
      let tagObj = void 0;
      let obj;
      if (identity2.isScalar(item)) {
        obj = item.value;
        let match = tags.filter((t) => t.identify?.(obj));
        if (match.length > 1) {
          const testMatch = match.filter((t) => t.test);
          if (testMatch.length > 0)
            match = testMatch;
        }
        tagObj = match.find((t) => t.format === item.format) ?? match.find((t) => !t.format);
      } else {
        obj = item;
        tagObj = tags.find((t) => t.nodeClass && obj instanceof t.nodeClass);
      }
      if (!tagObj) {
        const name2 = obj?.constructor?.name ?? (obj === null ? "null" : typeof obj);
        throw new Error(`Tag not resolved for ${name2} value`);
      }
      return tagObj;
    }
    function stringifyProps(node, tagObj, { anchors: anchors$1, doc }) {
      if (!doc.directives)
        return "";
      const props = [];
      const anchor = (identity2.isScalar(node) || identity2.isCollection(node)) && node.anchor;
      if (anchor && anchors.anchorIsValid(anchor)) {
        anchors$1.add(anchor);
        props.push(`&${anchor}`);
      }
      const tag = node.tag ?? (tagObj.default ? null : tagObj.tag);
      if (tag)
        props.push(doc.directives.tagString(tag));
      return props.join(" ");
    }
    function stringify9(item, ctx, onComment, onChompKeep) {
      if (identity2.isPair(item))
        return item.toString(ctx, onComment, onChompKeep);
      if (identity2.isAlias(item)) {
        if (ctx.doc.directives)
          return item.toString(ctx);
        if (ctx.resolvedAliases?.has(item)) {
          throw new TypeError(`Cannot stringify circular structure without alias nodes`);
        } else {
          if (ctx.resolvedAliases)
            ctx.resolvedAliases.add(item);
          else
            ctx.resolvedAliases = /* @__PURE__ */ new Set([item]);
          item = item.resolve(ctx.doc);
        }
      }
      let tagObj = void 0;
      const node = identity2.isNode(item) ? item : ctx.doc.createNode(item, { onTagObj: (o) => tagObj = o });
      tagObj ?? (tagObj = getTagObject(ctx.doc.schema.tags, node));
      const props = stringifyProps(node, tagObj, ctx);
      if (props.length > 0)
        ctx.indentAtStart = (ctx.indentAtStart ?? 0) + props.length + 1;
      const str = typeof tagObj.stringify === "function" ? tagObj.stringify(node, ctx, onComment, onChompKeep) : identity2.isScalar(node) ? stringifyString.stringifyString(node, ctx, onComment, onChompKeep) : node.toString(ctx, onComment, onChompKeep);
      if (!props)
        return str;
      return identity2.isScalar(node) || str[0] === "{" || str[0] === "[" ? `${props} ${str}` : `${props}
${ctx.indent}${str}`;
    }
    exports.createStringifyContext = createStringifyContext;
    exports.stringify = stringify9;
  }
});

// node_modules/yaml/dist/stringify/stringifyPair.js
var require_stringifyPair = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyPair.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var Scalar = require_Scalar();
    var stringify9 = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyPair({ key, value }, ctx, onComment, onChompKeep) {
      const { allNullValues, doc, indent, indentStep, options: { commentString, indentSeq, simpleKeys } } = ctx;
      let keyComment = identity2.isNode(key) && key.comment || null;
      if (simpleKeys) {
        if (keyComment) {
          throw new Error("With simple keys, key nodes cannot have comments");
        }
        if (identity2.isCollection(key) || !identity2.isNode(key) && typeof key === "object") {
          const msg = "With simple keys, collection cannot be used as a key value";
          throw new Error(msg);
        }
      }
      let explicitKey = !simpleKeys && (!key || keyComment && value == null && !ctx.inFlow || identity2.isCollection(key) || (identity2.isScalar(key) ? key.type === Scalar.Scalar.BLOCK_FOLDED || key.type === Scalar.Scalar.BLOCK_LITERAL : typeof key === "object"));
      ctx = Object.assign({}, ctx, {
        allNullValues: false,
        implicitKey: !explicitKey && (simpleKeys || !allNullValues),
        indent: indent + indentStep
      });
      let keyCommentDone = false;
      let chompKeep = false;
      let str = stringify9.stringify(key, ctx, () => keyCommentDone = true, () => chompKeep = true);
      if (!explicitKey && !ctx.inFlow && str.length > 1024) {
        if (simpleKeys)
          throw new Error("With simple keys, single line scalar must not span more than 1024 characters");
        explicitKey = true;
      }
      if (ctx.inFlow) {
        if (allNullValues || value == null) {
          if (keyCommentDone && onComment)
            onComment();
          return str === "" ? "?" : explicitKey ? `? ${str}` : str;
        }
      } else if (allNullValues && !simpleKeys || value == null && explicitKey) {
        str = `? ${str}`;
        if (keyComment && !keyCommentDone) {
          str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
        } else if (chompKeep && onChompKeep)
          onChompKeep();
        return str;
      }
      if (keyCommentDone)
        keyComment = null;
      if (explicitKey) {
        if (keyComment)
          str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
        str = `? ${str}
${indent}:`;
      } else {
        str = `${str}:`;
        if (keyComment)
          str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
      }
      let vsb, vcb, valueComment;
      if (identity2.isNode(value)) {
        vsb = !!value.spaceBefore;
        vcb = value.commentBefore;
        valueComment = value.comment;
      } else {
        vsb = false;
        vcb = null;
        valueComment = null;
        if (value && typeof value === "object")
          value = doc.createNode(value);
      }
      ctx.implicitKey = false;
      if (!explicitKey && !keyComment && identity2.isScalar(value))
        ctx.indentAtStart = str.length + 1;
      chompKeep = false;
      if (!indentSeq && indentStep.length >= 2 && !ctx.inFlow && !explicitKey && identity2.isSeq(value) && !value.flow && !value.tag && !value.anchor) {
        ctx.indent = ctx.indent.substring(2);
      }
      let valueCommentDone = false;
      const valueStr = stringify9.stringify(value, ctx, () => valueCommentDone = true, () => chompKeep = true);
      let ws = " ";
      if (keyComment || vsb || vcb) {
        ws = vsb ? "\n" : "";
        if (vcb) {
          const cs = commentString(vcb);
          ws += `
${stringifyComment.indentComment(cs, ctx.indent)}`;
        }
        if (valueStr === "" && !ctx.inFlow) {
          if (ws === "\n" && valueComment)
            ws = "\n\n";
        } else {
          ws += `
${ctx.indent}`;
        }
      } else if (!explicitKey && identity2.isCollection(value)) {
        const vs0 = valueStr[0];
        const nl0 = valueStr.indexOf("\n");
        const hasNewline = nl0 !== -1;
        const flow = ctx.inFlow ?? value.flow ?? value.items.length === 0;
        if (hasNewline || !flow) {
          let hasPropsLine = false;
          if (hasNewline && (vs0 === "&" || vs0 === "!")) {
            let sp0 = valueStr.indexOf(" ");
            if (vs0 === "&" && sp0 !== -1 && sp0 < nl0 && valueStr[sp0 + 1] === "!") {
              sp0 = valueStr.indexOf(" ", sp0 + 1);
            }
            if (sp0 === -1 || nl0 < sp0)
              hasPropsLine = true;
          }
          if (!hasPropsLine)
            ws = `
${ctx.indent}`;
        }
      } else if (valueStr === "" || valueStr[0] === "\n") {
        ws = "";
      }
      str += ws + valueStr;
      if (ctx.inFlow) {
        if (valueCommentDone && onComment)
          onComment();
      } else if (valueComment && !valueCommentDone) {
        str += stringifyComment.lineComment(str, ctx.indent, commentString(valueComment));
      } else if (chompKeep && onChompKeep) {
        onChompKeep();
      }
      return str;
    }
    exports.stringifyPair = stringifyPair;
  }
});

// node_modules/yaml/dist/log.js
var require_log = __commonJS({
  "node_modules/yaml/dist/log.js"(exports) {
    "use strict";
    var node_process = __require("process");
    function debug(logLevel, ...messages) {
      if (logLevel === "debug")
        console.log(...messages);
    }
    function warn(logLevel, warning) {
      if (logLevel === "debug" || logLevel === "warn") {
        if (typeof node_process.emitWarning === "function")
          node_process.emitWarning(warning);
        else
          console.warn(warning);
      }
    }
    exports.debug = debug;
    exports.warn = warn;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/merge.js
var require_merge = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/merge.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var Scalar = require_Scalar();
    var MERGE_KEY = "<<";
    var merge = {
      identify: (value) => value === MERGE_KEY || typeof value === "symbol" && value.description === MERGE_KEY,
      default: "key",
      tag: "tag:yaml.org,2002:merge",
      test: /^<<$/,
      resolve: () => Object.assign(new Scalar.Scalar(Symbol(MERGE_KEY)), {
        addToJSMap: addMergeToJSMap
      }),
      stringify: () => MERGE_KEY
    };
    var isMergeKey = (ctx, key) => (merge.identify(key) || identity2.isScalar(key) && (!key.type || key.type === Scalar.Scalar.PLAIN) && merge.identify(key.value)) && ctx?.doc.schema.tags.some((tag) => tag.tag === merge.tag && tag.default);
    function addMergeToJSMap(ctx, map, value) {
      const source2 = resolveAliasValue(ctx, value);
      if (identity2.isSeq(source2))
        for (const it of source2.items)
          mergeValue(ctx, map, it);
      else if (Array.isArray(source2))
        for (const it of source2)
          mergeValue(ctx, map, it);
      else
        mergeValue(ctx, map, source2);
    }
    function mergeValue(ctx, map, value) {
      const source2 = resolveAliasValue(ctx, value);
      if (!identity2.isMap(source2))
        throw new Error("Merge sources must be maps or map aliases");
      const srcMap = source2.toJSON(null, ctx, Map);
      for (const [key, value2] of srcMap) {
        if (map instanceof Map) {
          if (!map.has(key))
            map.set(key, value2);
        } else if (map instanceof Set) {
          map.add(key);
        } else if (!Object.prototype.hasOwnProperty.call(map, key)) {
          Object.defineProperty(map, key, {
            value: value2,
            writable: true,
            enumerable: true,
            configurable: true
          });
        }
      }
      return map;
    }
    function resolveAliasValue(ctx, value) {
      return ctx && identity2.isAlias(value) ? value.resolve(ctx.doc, ctx) : value;
    }
    exports.addMergeToJSMap = addMergeToJSMap;
    exports.isMergeKey = isMergeKey;
    exports.merge = merge;
  }
});

// node_modules/yaml/dist/nodes/addPairToJSMap.js
var require_addPairToJSMap = __commonJS({
  "node_modules/yaml/dist/nodes/addPairToJSMap.js"(exports) {
    "use strict";
    var log2 = require_log();
    var merge = require_merge();
    var stringify9 = require_stringify();
    var identity2 = require_identity();
    var toJS = require_toJS();
    function addPairToJSMap(ctx, map, { key, value }) {
      if (identity2.isNode(key) && key.addToJSMap)
        key.addToJSMap(ctx, map, value);
      else if (merge.isMergeKey(ctx, key))
        merge.addMergeToJSMap(ctx, map, value);
      else {
        const jsKey = toJS.toJS(key, "", ctx);
        if (map instanceof Map) {
          map.set(jsKey, toJS.toJS(value, jsKey, ctx));
        } else if (map instanceof Set) {
          map.add(jsKey);
        } else {
          const stringKey = stringifyKey(key, jsKey, ctx);
          const jsValue = toJS.toJS(value, stringKey, ctx);
          if (stringKey in map)
            Object.defineProperty(map, stringKey, {
              value: jsValue,
              writable: true,
              enumerable: true,
              configurable: true
            });
          else
            map[stringKey] = jsValue;
        }
      }
      return map;
    }
    function stringifyKey(key, jsKey, ctx) {
      if (jsKey === null)
        return "";
      if (typeof jsKey !== "object")
        return String(jsKey);
      if (identity2.isNode(key) && ctx?.doc) {
        const strCtx = stringify9.createStringifyContext(ctx.doc, {});
        strCtx.anchors = /* @__PURE__ */ new Set();
        for (const node of ctx.anchors.keys())
          strCtx.anchors.add(node.anchor);
        strCtx.inFlow = true;
        strCtx.inStringifyKey = true;
        const strKey = key.toString(strCtx);
        if (!ctx.mapKeyWarned) {
          let jsonStr = JSON.stringify(strKey);
          if (jsonStr.length > 40)
            jsonStr = jsonStr.substring(0, 36) + '..."';
          log2.warn(ctx.doc.options.logLevel, `Keys with collection values will be stringified due to JS Object restrictions: ${jsonStr}. Set mapAsMap: true to use object keys.`);
          ctx.mapKeyWarned = true;
        }
        return strKey;
      }
      return JSON.stringify(jsKey);
    }
    exports.addPairToJSMap = addPairToJSMap;
  }
});

// node_modules/yaml/dist/nodes/Pair.js
var require_Pair = __commonJS({
  "node_modules/yaml/dist/nodes/Pair.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var stringifyPair = require_stringifyPair();
    var addPairToJSMap = require_addPairToJSMap();
    var identity2 = require_identity();
    function createPair(key, value, ctx) {
      const k = createNode.createNode(key, void 0, ctx);
      const v = createNode.createNode(value, void 0, ctx);
      return new Pair(k, v);
    }
    var Pair = class _Pair {
      constructor(key, value = null) {
        Object.defineProperty(this, identity2.NODE_TYPE, { value: identity2.PAIR });
        this.key = key;
        this.value = value;
      }
      clone(schema) {
        let { key, value } = this;
        if (identity2.isNode(key))
          key = key.clone(schema);
        if (identity2.isNode(value))
          value = value.clone(schema);
        return new _Pair(key, value);
      }
      toJSON(_, ctx) {
        const pair = ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
        return addPairToJSMap.addPairToJSMap(ctx, pair, this);
      }
      toString(ctx, onComment, onChompKeep) {
        return ctx?.doc ? stringifyPair.stringifyPair(this, ctx, onComment, onChompKeep) : JSON.stringify(this);
      }
    };
    exports.Pair = Pair;
    exports.createPair = createPair;
  }
});

// node_modules/yaml/dist/stringify/stringifyCollection.js
var require_stringifyCollection = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyCollection.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var stringify9 = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyCollection(collection, ctx, options2) {
      const flow = ctx.inFlow ?? collection.flow;
      const stringify10 = flow ? stringifyFlowCollection : stringifyBlockCollection;
      return stringify10(collection, ctx, options2);
    }
    function stringifyBlockCollection({ comment, items }, ctx, { blockItemPrefix, flowChars, itemIndent, onChompKeep, onComment }) {
      const { indent, options: { commentString } } = ctx;
      const itemCtx = Object.assign({}, ctx, { indent: itemIndent, type: null });
      let chompKeep = false;
      const lines2 = [];
      for (let i = 0; i < items.length; ++i) {
        const item = items[i];
        let comment2 = null;
        if (identity2.isNode(item)) {
          if (!chompKeep && item.spaceBefore)
            lines2.push("");
          addCommentBefore(ctx, lines2, item.commentBefore, chompKeep);
          if (item.comment)
            comment2 = item.comment;
        } else if (identity2.isPair(item)) {
          const ik = identity2.isNode(item.key) ? item.key : null;
          if (ik) {
            if (!chompKeep && ik.spaceBefore)
              lines2.push("");
            addCommentBefore(ctx, lines2, ik.commentBefore, chompKeep);
          }
        }
        chompKeep = false;
        let str2 = stringify9.stringify(item, itemCtx, () => comment2 = null, () => chompKeep = true);
        if (comment2)
          str2 += stringifyComment.lineComment(str2, itemIndent, commentString(comment2));
        if (chompKeep && comment2)
          chompKeep = false;
        lines2.push(blockItemPrefix + str2);
      }
      let str;
      if (lines2.length === 0) {
        str = flowChars.start + flowChars.end;
      } else {
        str = lines2[0];
        for (let i = 1; i < lines2.length; ++i) {
          const line2 = lines2[i];
          str += line2 ? `
${indent}${line2}` : "\n";
        }
      }
      if (comment) {
        str += "\n" + stringifyComment.indentComment(commentString(comment), indent);
        if (onComment)
          onComment();
      } else if (chompKeep && onChompKeep)
        onChompKeep();
      return str;
    }
    function stringifyFlowCollection({ items }, ctx, { flowChars, itemIndent }) {
      const { indent, indentStep, flowCollectionPadding: fcPadding, options: { commentString } } = ctx;
      itemIndent += indentStep;
      const itemCtx = Object.assign({}, ctx, {
        indent: itemIndent,
        inFlow: true,
        type: null
      });
      let reqNewline = false;
      let linesAtValue = 0;
      const lines2 = [];
      for (let i = 0; i < items.length; ++i) {
        const item = items[i];
        let comment = null;
        if (identity2.isNode(item)) {
          if (item.spaceBefore)
            lines2.push("");
          addCommentBefore(ctx, lines2, item.commentBefore, false);
          if (item.comment)
            comment = item.comment;
        } else if (identity2.isPair(item)) {
          const ik = identity2.isNode(item.key) ? item.key : null;
          if (ik) {
            if (ik.spaceBefore)
              lines2.push("");
            addCommentBefore(ctx, lines2, ik.commentBefore, false);
            if (ik.comment)
              reqNewline = true;
          }
          const iv = identity2.isNode(item.value) ? item.value : null;
          if (iv) {
            if (iv.comment)
              comment = iv.comment;
            if (iv.commentBefore)
              reqNewline = true;
          } else if (item.value == null && ik?.comment) {
            comment = ik.comment;
          }
        }
        if (comment)
          reqNewline = true;
        let str = stringify9.stringify(item, itemCtx, () => comment = null);
        reqNewline || (reqNewline = lines2.length > linesAtValue || str.includes("\n"));
        if (i < items.length - 1) {
          str += ",";
        } else if (ctx.options.trailingComma) {
          if (ctx.options.lineWidth > 0) {
            reqNewline || (reqNewline = lines2.reduce((sum3, line2) => sum3 + line2.length + 2, 2) + (str.length + 2) > ctx.options.lineWidth);
          }
          if (reqNewline) {
            str += ",";
          }
        }
        if (comment)
          str += stringifyComment.lineComment(str, itemIndent, commentString(comment));
        lines2.push(str);
        linesAtValue = lines2.length;
      }
      const { start, end } = flowChars;
      if (lines2.length === 0) {
        return start + end;
      } else {
        if (!reqNewline) {
          const len = lines2.reduce((sum3, line2) => sum3 + line2.length + 2, 2);
          reqNewline = ctx.options.lineWidth > 0 && len > ctx.options.lineWidth;
        }
        if (reqNewline) {
          let str = start;
          for (const line2 of lines2)
            str += line2 ? `
${indentStep}${indent}${line2}` : "\n";
          return `${str}
${indent}${end}`;
        } else {
          return `${start}${fcPadding}${lines2.join(" ")}${fcPadding}${end}`;
        }
      }
    }
    function addCommentBefore({ indent, options: { commentString } }, lines2, comment, chompKeep) {
      if (comment && chompKeep)
        comment = comment.replace(/^\n+/, "");
      if (comment) {
        const ic = stringifyComment.indentComment(commentString(comment), indent);
        lines2.push(ic.trimStart());
      }
    }
    exports.stringifyCollection = stringifyCollection;
  }
});

// node_modules/yaml/dist/nodes/YAMLMap.js
var require_YAMLMap = __commonJS({
  "node_modules/yaml/dist/nodes/YAMLMap.js"(exports) {
    "use strict";
    var stringifyCollection = require_stringifyCollection();
    var addPairToJSMap = require_addPairToJSMap();
    var Collection = require_Collection();
    var identity2 = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    function findPair(items, key) {
      const k = identity2.isScalar(key) ? key.value : key;
      for (const it of items) {
        if (identity2.isPair(it)) {
          if (it.key === key || it.key === k)
            return it;
          if (identity2.isScalar(it.key) && it.key.value === k)
            return it;
        }
      }
      return void 0;
    }
    var YAMLMap = class extends Collection.Collection {
      static get tagName() {
        return "tag:yaml.org,2002:map";
      }
      constructor(schema) {
        super(identity2.MAP, schema);
        this.items = [];
      }
      /**
       * A generic collection parsing method that can be extended
       * to other node classes that inherit from YAMLMap
       */
      static from(schema, obj, ctx) {
        const { keepUndefined, replacer } = ctx;
        const map = new this(schema);
        const add2 = (key, value) => {
          if (typeof replacer === "function")
            value = replacer.call(obj, key, value);
          else if (Array.isArray(replacer) && !replacer.includes(key))
            return;
          if (value !== void 0 || keepUndefined)
            map.items.push(Pair.createPair(key, value, ctx));
        };
        if (obj instanceof Map) {
          for (const [key, value] of obj)
            add2(key, value);
        } else if (obj && typeof obj === "object") {
          for (const key of Object.keys(obj))
            add2(key, obj[key]);
        }
        if (typeof schema.sortMapEntries === "function") {
          map.items.sort(schema.sortMapEntries);
        }
        return map;
      }
      /**
       * Adds a value to the collection.
       *
       * @param overwrite - If not set `true`, using a key that is already in the
       *   collection will throw. Otherwise, overwrites the previous value.
       */
      add(pair, overwrite) {
        let _pair;
        if (identity2.isPair(pair))
          _pair = pair;
        else if (!pair || typeof pair !== "object" || !("key" in pair)) {
          _pair = new Pair.Pair(pair, pair?.value);
        } else
          _pair = new Pair.Pair(pair.key, pair.value);
        const prev = findPair(this.items, _pair.key);
        const sortEntries = this.schema?.sortMapEntries;
        if (prev) {
          if (!overwrite)
            throw new Error(`Key ${_pair.key} already set`);
          if (identity2.isScalar(prev.value) && Scalar.isScalarValue(_pair.value))
            prev.value.value = _pair.value;
          else
            prev.value = _pair.value;
        } else if (sortEntries) {
          const i = this.items.findIndex((item) => sortEntries(_pair, item) < 0);
          if (i === -1)
            this.items.push(_pair);
          else
            this.items.splice(i, 0, _pair);
        } else {
          this.items.push(_pair);
        }
      }
      delete(key) {
        const it = findPair(this.items, key);
        if (!it)
          return false;
        const del = this.items.splice(this.items.indexOf(it), 1);
        return del.length > 0;
      }
      get(key, keepScalar) {
        const it = findPair(this.items, key);
        const node = it?.value;
        return (!keepScalar && identity2.isScalar(node) ? node.value : node) ?? void 0;
      }
      has(key) {
        return !!findPair(this.items, key);
      }
      set(key, value) {
        this.add(new Pair.Pair(key, value), true);
      }
      /**
       * @param ctx - Conversion context, originally set in Document#toJS()
       * @param {Class} Type - If set, forces the returned collection type
       * @returns Instance of Type, Map, or Object
       */
      toJSON(_, ctx, Type) {
        const map = Type ? new Type() : ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
        if (ctx?.onCreate)
          ctx.onCreate(map);
        for (const item of this.items)
          addPairToJSMap.addPairToJSMap(ctx, map, item);
        return map;
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        for (const item of this.items) {
          if (!identity2.isPair(item))
            throw new Error(`Map items must all be pairs; found ${JSON.stringify(item)} instead`);
        }
        if (!ctx.allNullValues && this.hasAllNullValues(false))
          ctx = Object.assign({}, ctx, { allNullValues: true });
        return stringifyCollection.stringifyCollection(this, ctx, {
          blockItemPrefix: "",
          flowChars: { start: "{", end: "}" },
          itemIndent: ctx.indent || "",
          onChompKeep,
          onComment
        });
      }
    };
    exports.YAMLMap = YAMLMap;
    exports.findPair = findPair;
  }
});

// node_modules/yaml/dist/schema/common/map.js
var require_map = __commonJS({
  "node_modules/yaml/dist/schema/common/map.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var YAMLMap = require_YAMLMap();
    var map = {
      collection: "map",
      default: true,
      nodeClass: YAMLMap.YAMLMap,
      tag: "tag:yaml.org,2002:map",
      resolve(map2, onError) {
        if (!identity2.isMap(map2))
          onError("Expected a mapping for this tag");
        return map2;
      },
      createNode: (schema, obj, ctx) => YAMLMap.YAMLMap.from(schema, obj, ctx)
    };
    exports.map = map;
  }
});

// node_modules/yaml/dist/nodes/YAMLSeq.js
var require_YAMLSeq = __commonJS({
  "node_modules/yaml/dist/nodes/YAMLSeq.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var stringifyCollection = require_stringifyCollection();
    var Collection = require_Collection();
    var identity2 = require_identity();
    var Scalar = require_Scalar();
    var toJS = require_toJS();
    var YAMLSeq = class extends Collection.Collection {
      static get tagName() {
        return "tag:yaml.org,2002:seq";
      }
      constructor(schema) {
        super(identity2.SEQ, schema);
        this.items = [];
      }
      add(value) {
        this.items.push(value);
      }
      /**
       * Removes a value from the collection.
       *
       * `key` must contain a representation of an integer for this to succeed.
       * It may be wrapped in a `Scalar`.
       *
       * @returns `true` if the item was found and removed.
       */
      delete(key) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          return false;
        const del = this.items.splice(idx, 1);
        return del.length > 0;
      }
      get(key, keepScalar) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          return void 0;
        const it = this.items[idx];
        return !keepScalar && identity2.isScalar(it) ? it.value : it;
      }
      /**
       * Checks if the collection includes a value with the key `key`.
       *
       * `key` must contain a representation of an integer for this to succeed.
       * It may be wrapped in a `Scalar`.
       */
      has(key) {
        const idx = asItemIndex(key);
        return typeof idx === "number" && idx < this.items.length;
      }
      /**
       * Sets a value in this collection. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       *
       * If `key` does not contain a representation of an integer, this will throw.
       * It may be wrapped in a `Scalar`.
       */
      set(key, value) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          throw new Error(`Expected a valid index, not ${key}.`);
        const prev = this.items[idx];
        if (identity2.isScalar(prev) && Scalar.isScalarValue(value))
          prev.value = value;
        else
          this.items[idx] = value;
      }
      toJSON(_, ctx) {
        const seq = [];
        if (ctx?.onCreate)
          ctx.onCreate(seq);
        let i = 0;
        for (const item of this.items)
          seq.push(toJS.toJS(item, String(i++), ctx));
        return seq;
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        return stringifyCollection.stringifyCollection(this, ctx, {
          blockItemPrefix: "- ",
          flowChars: { start: "[", end: "]" },
          itemIndent: (ctx.indent || "") + "  ",
          onChompKeep,
          onComment
        });
      }
      static from(schema, obj, ctx) {
        const { replacer } = ctx;
        const seq = new this(schema);
        if (obj && Symbol.iterator in Object(obj)) {
          let i = 0;
          for (let it of obj) {
            if (typeof replacer === "function") {
              const key = obj instanceof Set ? it : String(i++);
              it = replacer.call(obj, key, it);
            }
            seq.items.push(createNode.createNode(it, void 0, ctx));
          }
        }
        return seq;
      }
    };
    function asItemIndex(key) {
      let idx = identity2.isScalar(key) ? key.value : key;
      if (idx && typeof idx === "string")
        idx = Number(idx);
      return typeof idx === "number" && Number.isInteger(idx) && idx >= 0 ? idx : null;
    }
    exports.YAMLSeq = YAMLSeq;
  }
});

// node_modules/yaml/dist/schema/common/seq.js
var require_seq = __commonJS({
  "node_modules/yaml/dist/schema/common/seq.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var YAMLSeq = require_YAMLSeq();
    var seq = {
      collection: "seq",
      default: true,
      nodeClass: YAMLSeq.YAMLSeq,
      tag: "tag:yaml.org,2002:seq",
      resolve(seq2, onError) {
        if (!identity2.isSeq(seq2))
          onError("Expected a sequence for this tag");
        return seq2;
      },
      createNode: (schema, obj, ctx) => YAMLSeq.YAMLSeq.from(schema, obj, ctx)
    };
    exports.seq = seq;
  }
});

// node_modules/yaml/dist/schema/common/string.js
var require_string = __commonJS({
  "node_modules/yaml/dist/schema/common/string.js"(exports) {
    "use strict";
    var stringifyString = require_stringifyString();
    var string = {
      identify: (value) => typeof value === "string",
      default: true,
      tag: "tag:yaml.org,2002:str",
      resolve: (str) => str,
      stringify(item, ctx, onComment, onChompKeep) {
        ctx = Object.assign({ actualString: true }, ctx);
        return stringifyString.stringifyString(item, ctx, onComment, onChompKeep);
      }
    };
    exports.string = string;
  }
});

// node_modules/yaml/dist/schema/common/null.js
var require_null = __commonJS({
  "node_modules/yaml/dist/schema/common/null.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var nullTag = {
      identify: (value) => value == null,
      createNode: () => new Scalar.Scalar(null),
      default: true,
      tag: "tag:yaml.org,2002:null",
      test: /^(?:~|[Nn]ull|NULL)?$/,
      resolve: () => new Scalar.Scalar(null),
      stringify: ({ source: source2 }, ctx) => typeof source2 === "string" && nullTag.test.test(source2) ? source2 : ctx.options.nullStr
    };
    exports.nullTag = nullTag;
  }
});

// node_modules/yaml/dist/schema/core/bool.js
var require_bool = __commonJS({
  "node_modules/yaml/dist/schema/core/bool.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var boolTag = {
      identify: (value) => typeof value === "boolean",
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:[Tt]rue|TRUE|[Ff]alse|FALSE)$/,
      resolve: (str) => new Scalar.Scalar(str[0] === "t" || str[0] === "T"),
      stringify({ source: source2, value }, ctx) {
        if (source2 && boolTag.test.test(source2)) {
          const sv = source2[0] === "t" || source2[0] === "T";
          if (value === sv)
            return source2;
        }
        return value ? ctx.options.trueStr : ctx.options.falseStr;
      }
    };
    exports.boolTag = boolTag;
  }
});

// node_modules/yaml/dist/stringify/stringifyNumber.js
var require_stringifyNumber = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyNumber.js"(exports) {
    "use strict";
    function stringifyNumber({ format, minFractionDigits, tag, value }) {
      if (typeof value === "bigint")
        return String(value);
      const num = typeof value === "number" ? value : Number(value);
      if (!isFinite(num))
        return isNaN(num) ? ".nan" : num < 0 ? "-.inf" : ".inf";
      let n3 = Object.is(value, -0) ? "-0" : JSON.stringify(value);
      if (!format && minFractionDigits && (!tag || tag === "tag:yaml.org,2002:float") && /^-?\d/.test(n3) && !n3.includes("e")) {
        let i = n3.indexOf(".");
        if (i < 0) {
          i = n3.length;
          n3 += ".";
        }
        let d = minFractionDigits - (n3.length - i - 1);
        while (d-- > 0)
          n3 += "0";
      }
      return n3;
    }
    exports.stringifyNumber = stringifyNumber;
  }
});

// node_modules/yaml/dist/schema/core/float.js
var require_float = __commonJS({
  "node_modules/yaml/dist/schema/core/float.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyNumber = require_stringifyNumber();
    var floatNaN = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
      resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
      stringify: stringifyNumber.stringifyNumber
    };
    var floatExp = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "EXP",
      test: /^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)[eE][-+]?[0-9]+$/,
      resolve: (str) => parseFloat(str),
      stringify(node) {
        const num = Number(node.value);
        return isFinite(num) ? num.toExponential() : stringifyNumber.stringifyNumber(node);
      }
    };
    var float = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^[-+]?(?:\.[0-9]+|[0-9]+\.[0-9]*)$/,
      resolve(str) {
        const node = new Scalar.Scalar(parseFloat(str));
        const dot = str.indexOf(".");
        if (dot !== -1 && str[str.length - 1] === "0")
          node.minFractionDigits = str.length - dot - 1;
        return node;
      },
      stringify: stringifyNumber.stringifyNumber
    };
    exports.float = float;
    exports.floatExp = floatExp;
    exports.floatNaN = floatNaN;
  }
});

// node_modules/yaml/dist/schema/core/int.js
var require_int = __commonJS({
  "node_modules/yaml/dist/schema/core/int.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
    var intResolve = (str, offset, radix, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str.substring(offset), radix);
    function intStringify(node, radix, prefix2) {
      const { value } = node;
      if (intIdentify(value) && value >= 0)
        return prefix2 + value.toString(radix);
      return stringifyNumber.stringifyNumber(node);
    }
    var intOct = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^0o[0-7]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 8, opt),
      stringify: (node) => intStringify(node, 8, "0o")
    };
    var int = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 0, 10, opt),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^0x[0-9a-fA-F]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 16, opt),
      stringify: (node) => intStringify(node, 16, "0x")
    };
    exports.int = int;
    exports.intHex = intHex;
    exports.intOct = intOct;
  }
});

// node_modules/yaml/dist/schema/core/schema.js
var require_schema = __commonJS({
  "node_modules/yaml/dist/schema/core/schema.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int = require_int();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.boolTag,
      int.intOct,
      int.int,
      int.intHex,
      float.floatNaN,
      float.floatExp,
      float.float
    ];
    exports.schema = schema;
  }
});

// node_modules/yaml/dist/schema/json/schema.js
var require_schema2 = __commonJS({
  "node_modules/yaml/dist/schema/json/schema.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var map = require_map();
    var seq = require_seq();
    function intIdentify(value) {
      return typeof value === "bigint" || Number.isInteger(value);
    }
    var stringifyJSON = ({ value }) => JSON.stringify(value);
    var jsonScalars = [
      {
        identify: (value) => typeof value === "string",
        default: true,
        tag: "tag:yaml.org,2002:str",
        resolve: (str) => str,
        stringify: stringifyJSON
      },
      {
        identify: (value) => value == null,
        createNode: () => new Scalar.Scalar(null),
        default: true,
        tag: "tag:yaml.org,2002:null",
        test: /^null$/,
        resolve: () => null,
        stringify: stringifyJSON
      },
      {
        identify: (value) => typeof value === "boolean",
        default: true,
        tag: "tag:yaml.org,2002:bool",
        test: /^true$|^false$/,
        resolve: (str) => str === "true",
        stringify: stringifyJSON
      },
      {
        identify: intIdentify,
        default: true,
        tag: "tag:yaml.org,2002:int",
        test: /^-?(?:0|[1-9][0-9]*)$/,
        resolve: (str, _onError, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str, 10),
        stringify: ({ value }) => intIdentify(value) ? value.toString() : JSON.stringify(value)
      },
      {
        identify: (value) => typeof value === "number",
        default: true,
        tag: "tag:yaml.org,2002:float",
        test: /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$/,
        resolve: (str) => parseFloat(str),
        stringify: stringifyJSON
      }
    ];
    var jsonError = {
      default: true,
      tag: "",
      test: /^/,
      resolve(str, onError) {
        onError(`Unresolved plain scalar ${JSON.stringify(str)}`);
        return str;
      }
    };
    var schema = [map.map, seq.seq].concat(jsonScalars, jsonError);
    exports.schema = schema;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/binary.js
var require_binary = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/binary.js"(exports) {
    "use strict";
    var node_buffer = __require("buffer");
    var Scalar = require_Scalar();
    var stringifyString = require_stringifyString();
    var binary = {
      identify: (value) => value instanceof Uint8Array,
      // Buffer inherits from Uint8Array
      default: false,
      tag: "tag:yaml.org,2002:binary",
      /**
       * Returns a Buffer in node and an Uint8Array in browsers
       *
       * To use the resulting buffer as an image, you'll want to do something like:
       *
       *   const blob = new Blob([buffer], { type: 'image/jpeg' })
       *   document.querySelector('#photo').src = URL.createObjectURL(blob)
       */
      resolve(src, onError) {
        if (typeof node_buffer.Buffer === "function") {
          return node_buffer.Buffer.from(src, "base64");
        } else if (typeof atob === "function") {
          const str = atob(src.replace(/[\n\r]/g, ""));
          const buffer = new Uint8Array(str.length);
          for (let i = 0; i < str.length; ++i)
            buffer[i] = str.charCodeAt(i);
          return buffer;
        } else {
          onError("This environment does not support reading binary tags; either Buffer or atob is required");
          return src;
        }
      },
      stringify({ comment, type, value }, ctx, onComment, onChompKeep) {
        if (!value)
          return "";
        const buf = value;
        let str;
        if (typeof node_buffer.Buffer === "function") {
          str = buf instanceof node_buffer.Buffer ? buf.toString("base64") : node_buffer.Buffer.from(buf.buffer).toString("base64");
        } else if (typeof btoa === "function") {
          let s = "";
          for (let i = 0; i < buf.length; ++i)
            s += String.fromCharCode(buf[i]);
          str = btoa(s);
        } else {
          throw new Error("This environment does not support writing binary tags; either Buffer or btoa is required");
        }
        type ?? (type = Scalar.Scalar.BLOCK_LITERAL);
        if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
          const lineWidth = Math.max(ctx.options.lineWidth - ctx.indent.length, ctx.options.minContentWidth);
          const n3 = Math.ceil(str.length / lineWidth);
          const lines2 = new Array(n3);
          for (let i = 0, o = 0; i < n3; ++i, o += lineWidth) {
            lines2[i] = str.substr(o, lineWidth);
          }
          str = lines2.join(type === Scalar.Scalar.BLOCK_LITERAL ? "\n" : " ");
        }
        return stringifyString.stringifyString({ comment, type, value: str }, ctx, onComment, onChompKeep);
      }
    };
    exports.binary = binary;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/pairs.js
var require_pairs = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/pairs.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLSeq = require_YAMLSeq();
    function resolvePairs(seq, onError) {
      if (identity2.isSeq(seq)) {
        for (let i = 0; i < seq.items.length; ++i) {
          let item = seq.items[i];
          if (identity2.isPair(item))
            continue;
          else if (identity2.isMap(item)) {
            if (item.items.length > 1)
              onError("Each pair must have its own sequence indicator");
            const pair = item.items[0] || new Pair.Pair(new Scalar.Scalar(null));
            if (item.commentBefore)
              pair.key.commentBefore = pair.key.commentBefore ? `${item.commentBefore}
${pair.key.commentBefore}` : item.commentBefore;
            if (item.comment) {
              const cn = pair.value ?? pair.key;
              cn.comment = cn.comment ? `${item.comment}
${cn.comment}` : item.comment;
            }
            item = pair;
          }
          seq.items[i] = identity2.isPair(item) ? item : new Pair.Pair(item);
        }
      } else
        onError("Expected a sequence for this tag");
      return seq;
    }
    function createPairs(schema, iterable, ctx) {
      const { replacer } = ctx;
      const pairs2 = new YAMLSeq.YAMLSeq(schema);
      pairs2.tag = "tag:yaml.org,2002:pairs";
      let i = 0;
      if (iterable && Symbol.iterator in Object(iterable))
        for (let it of iterable) {
          if (typeof replacer === "function")
            it = replacer.call(iterable, String(i++), it);
          let key, value;
          if (Array.isArray(it)) {
            if (it.length === 2) {
              key = it[0];
              value = it[1];
            } else
              throw new TypeError(`Expected [key, value] tuple: ${it}`);
          } else if (it && it instanceof Object) {
            const keys = Object.keys(it);
            if (keys.length === 1) {
              key = keys[0];
              value = it[key];
            } else {
              throw new TypeError(`Expected tuple with one key, not ${keys.length} keys`);
            }
          } else {
            key = it;
          }
          pairs2.items.push(Pair.createPair(key, value, ctx));
        }
      return pairs2;
    }
    var pairs = {
      collection: "seq",
      default: false,
      tag: "tag:yaml.org,2002:pairs",
      resolve: resolvePairs,
      createNode: createPairs
    };
    exports.createPairs = createPairs;
    exports.pairs = pairs;
    exports.resolvePairs = resolvePairs;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/omap.js
var require_omap = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/omap.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var toJS = require_toJS();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var pairs = require_pairs();
    var YAMLOMap = class _YAMLOMap extends YAMLSeq.YAMLSeq {
      constructor() {
        super();
        this.add = YAMLMap.YAMLMap.prototype.add.bind(this);
        this.delete = YAMLMap.YAMLMap.prototype.delete.bind(this);
        this.get = YAMLMap.YAMLMap.prototype.get.bind(this);
        this.has = YAMLMap.YAMLMap.prototype.has.bind(this);
        this.set = YAMLMap.YAMLMap.prototype.set.bind(this);
        this.tag = _YAMLOMap.tag;
      }
      /**
       * If `ctx` is given, the return type is actually `Map<unknown, unknown>`,
       * but TypeScript won't allow widening the signature of a child method.
       */
      toJSON(_, ctx) {
        if (!ctx)
          return super.toJSON(_);
        const map = /* @__PURE__ */ new Map();
        if (ctx?.onCreate)
          ctx.onCreate(map);
        for (const pair of this.items) {
          let key, value;
          if (identity2.isPair(pair)) {
            key = toJS.toJS(pair.key, "", ctx);
            value = toJS.toJS(pair.value, key, ctx);
          } else {
            key = toJS.toJS(pair, "", ctx);
          }
          if (map.has(key))
            throw new Error("Ordered maps must not include duplicate keys");
          map.set(key, value);
        }
        return map;
      }
      static from(schema, iterable, ctx) {
        const pairs$1 = pairs.createPairs(schema, iterable, ctx);
        const omap2 = new this();
        omap2.items = pairs$1.items;
        return omap2;
      }
    };
    YAMLOMap.tag = "tag:yaml.org,2002:omap";
    var omap = {
      collection: "seq",
      identify: (value) => value instanceof Map,
      nodeClass: YAMLOMap,
      default: false,
      tag: "tag:yaml.org,2002:omap",
      resolve(seq, onError) {
        const pairs$1 = pairs.resolvePairs(seq, onError);
        const seenKeys = [];
        for (const { key } of pairs$1.items) {
          if (identity2.isScalar(key)) {
            if (seenKeys.includes(key.value)) {
              onError(`Ordered maps must not include duplicate keys: ${key.value}`);
            } else {
              seenKeys.push(key.value);
            }
          }
        }
        return Object.assign(new YAMLOMap(), pairs$1);
      },
      createNode: (schema, iterable, ctx) => YAMLOMap.from(schema, iterable, ctx)
    };
    exports.YAMLOMap = YAMLOMap;
    exports.omap = omap;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/bool.js
var require_bool2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/bool.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    function boolStringify({ value, source: source2 }, ctx) {
      const boolObj = value ? trueTag : falseTag;
      if (source2 && boolObj.test.test(source2))
        return source2;
      return value ? ctx.options.trueStr : ctx.options.falseStr;
    }
    var trueTag = {
      identify: (value) => value === true,
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:Y|y|[Yy]es|YES|[Tt]rue|TRUE|[Oo]n|ON)$/,
      resolve: () => new Scalar.Scalar(true),
      stringify: boolStringify
    };
    var falseTag = {
      identify: (value) => value === false,
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:N|n|[Nn]o|NO|[Ff]alse|FALSE|[Oo]ff|OFF)$/,
      resolve: () => new Scalar.Scalar(false),
      stringify: boolStringify
    };
    exports.falseTag = falseTag;
    exports.trueTag = trueTag;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/float.js
var require_float2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/float.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyNumber = require_stringifyNumber();
    var floatNaN = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
      resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
      stringify: stringifyNumber.stringifyNumber
    };
    var floatExp = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "EXP",
      test: /^[-+]?(?:[0-9][0-9_]*)?(?:\.[0-9_]*)?[eE][-+]?[0-9]+$/,
      resolve: (str) => parseFloat(str.replace(/_/g, "")),
      stringify(node) {
        const num = Number(node.value);
        return isFinite(num) ? num.toExponential() : stringifyNumber.stringifyNumber(node);
      }
    };
    var float = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^[-+]?(?:[0-9][0-9_]*)?\.[0-9_]*$/,
      resolve(str) {
        const node = new Scalar.Scalar(parseFloat(str.replace(/_/g, "")));
        const dot = str.indexOf(".");
        if (dot !== -1) {
          const f = str.substring(dot + 1).replace(/_/g, "");
          if (f[f.length - 1] === "0")
            node.minFractionDigits = f.length;
        }
        return node;
      },
      stringify: stringifyNumber.stringifyNumber
    };
    exports.float = float;
    exports.floatExp = floatExp;
    exports.floatNaN = floatNaN;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/int.js
var require_int2 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/int.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
    function intResolve(str, offset, radix, { intAsBigInt }) {
      const sign = str[0];
      if (sign === "-" || sign === "+")
        offset += 1;
      str = str.substring(offset).replace(/_/g, "");
      if (intAsBigInt) {
        switch (radix) {
          case 2:
            str = `0b${str}`;
            break;
          case 8:
            str = `0o${str}`;
            break;
          case 16:
            str = `0x${str}`;
            break;
        }
        const n4 = BigInt(str);
        return sign === "-" ? BigInt(-1) * n4 : n4;
      }
      const n3 = parseInt(str, radix);
      return sign === "-" ? -1 * n3 : n3;
    }
    function intStringify(node, radix, prefix2) {
      const { value } = node;
      if (intIdentify(value)) {
        const str = value.toString(radix);
        return value < 0 ? "-" + prefix2 + str.substr(1) : prefix2 + str;
      }
      return stringifyNumber.stringifyNumber(node);
    }
    var intBin = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "BIN",
      test: /^[-+]?0b[0-1_]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 2, opt),
      stringify: (node) => intStringify(node, 2, "0b")
    };
    var intOct = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^[-+]?0[0-7_]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 1, 8, opt),
      stringify: (node) => intStringify(node, 8, "0")
    };
    var int = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9][0-9_]*$/,
      resolve: (str, _onError, opt) => intResolve(str, 0, 10, opt),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^[-+]?0x[0-9a-fA-F_]+$/,
      resolve: (str, _onError, opt) => intResolve(str, 2, 16, opt),
      stringify: (node) => intStringify(node, 16, "0x")
    };
    exports.int = int;
    exports.intBin = intBin;
    exports.intHex = intHex;
    exports.intOct = intOct;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/set.js
var require_set = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/set.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var YAMLSet = class _YAMLSet extends YAMLMap.YAMLMap {
      constructor(schema) {
        super(schema);
        this.tag = _YAMLSet.tag;
      }
      add(key) {
        let pair;
        if (identity2.isPair(key))
          pair = key;
        else if (key && typeof key === "object" && "key" in key && "value" in key && key.value === null)
          pair = new Pair.Pair(key.key, null);
        else
          pair = new Pair.Pair(key, null);
        const prev = YAMLMap.findPair(this.items, pair.key);
        if (!prev)
          this.items.push(pair);
      }
      /**
       * If `keepPair` is `true`, returns the Pair matching `key`.
       * Otherwise, returns the value of that Pair's key.
       */
      get(key, keepPair) {
        const pair = YAMLMap.findPair(this.items, key);
        return !keepPair && identity2.isPair(pair) ? identity2.isScalar(pair.key) ? pair.key.value : pair.key : pair;
      }
      set(key, value) {
        if (typeof value !== "boolean")
          throw new Error(`Expected boolean value for set(key, value) in a YAML set, not ${typeof value}`);
        const prev = YAMLMap.findPair(this.items, key);
        if (prev && !value) {
          this.items.splice(this.items.indexOf(prev), 1);
        } else if (!prev && value) {
          this.items.push(new Pair.Pair(key));
        }
      }
      toJSON(_, ctx) {
        return super.toJSON(_, ctx, Set);
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        if (this.hasAllNullValues(true))
          return super.toString(Object.assign({}, ctx, { allNullValues: true }), onComment, onChompKeep);
        else
          throw new Error("Set items must all have null values");
      }
      static from(schema, iterable, ctx) {
        const { replacer } = ctx;
        const set2 = new this(schema);
        if (iterable && Symbol.iterator in Object(iterable))
          for (let value of iterable) {
            if (typeof replacer === "function")
              value = replacer.call(iterable, value, value);
            set2.items.push(Pair.createPair(value, null, ctx));
          }
        return set2;
      }
    };
    YAMLSet.tag = "tag:yaml.org,2002:set";
    var set = {
      collection: "map",
      identify: (value) => value instanceof Set,
      nodeClass: YAMLSet,
      default: false,
      tag: "tag:yaml.org,2002:set",
      createNode: (schema, iterable, ctx) => YAMLSet.from(schema, iterable, ctx),
      resolve(map, onError) {
        if (identity2.isMap(map)) {
          if (map.hasAllNullValues(true))
            return Object.assign(new YAMLSet(), map);
          else
            onError("Set items must all have null values");
        } else
          onError("Expected a mapping for this tag");
        return map;
      }
    };
    exports.YAMLSet = YAMLSet;
    exports.set = set;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/timestamp.js
var require_timestamp = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/timestamp.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    function parseSexagesimal(str, asBigInt) {
      const sign = str[0];
      const parts = sign === "-" || sign === "+" ? str.substring(1) : str;
      const num = (n3) => asBigInt ? BigInt(n3) : Number(n3);
      const res = parts.replace(/_/g, "").split(":").reduce((res2, p) => res2 * num(60) + num(p), num(0));
      return sign === "-" ? num(-1) * res : res;
    }
    function stringifySexagesimal(node) {
      let { value } = node;
      let num = (n3) => n3;
      if (typeof value === "bigint")
        num = (n3) => BigInt(n3);
      else if (isNaN(value) || !isFinite(value))
        return stringifyNumber.stringifyNumber(node);
      let sign = "";
      if (value < 0) {
        sign = "-";
        value *= num(-1);
      }
      const _60 = num(60);
      const parts = [value % _60];
      if (value < 60) {
        parts.unshift(0);
      } else {
        value = (value - parts[0]) / _60;
        parts.unshift(value % _60);
        if (value >= 60) {
          value = (value - parts[0]) / _60;
          parts.unshift(value);
        }
      }
      return sign + parts.map((n3) => String(n3).padStart(2, "0")).join(":").replace(/000000\d*$/, "");
    }
    var intTime = {
      identify: (value) => typeof value === "bigint" || Number.isInteger(value),
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "TIME",
      test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+$/,
      resolve: (str, _onError, { intAsBigInt }) => parseSexagesimal(str, intAsBigInt),
      stringify: stringifySexagesimal
    };
    var floatTime = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "TIME",
      test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\.[0-9_]*$/,
      resolve: (str) => parseSexagesimal(str, false),
      stringify: stringifySexagesimal
    };
    var timestamp = {
      identify: (value) => value instanceof Date,
      default: true,
      tag: "tag:yaml.org,2002:timestamp",
      // If the time zone is omitted, the timestamp is assumed to be specified in UTC. The time part
      // may be omitted altogether, resulting in a date format. In such a case, the time part is
      // assumed to be 00:00:00Z (start of day, UTC).
      test: RegExp("^([0-9]{4})-([0-9]{1,2})-([0-9]{1,2})(?:(?:t|T|[ \\t]+)([0-9]{1,2}):([0-9]{1,2}):([0-9]{1,2}(\\.[0-9]+)?)(?:[ \\t]*(Z|[-+][012]?[0-9](?::[0-9]{2})?))?)?$"),
      resolve(str) {
        const match = str.match(timestamp.test);
        if (!match)
          throw new Error("!!timestamp expects a date, starting with yyyy-mm-dd");
        const [, year, month, day2, hour3, minute, second] = match.map(Number);
        const millisec = match[7] ? Number((match[7] + "00").substr(1, 3)) : 0;
        let date = Date.UTC(year, month - 1, day2, hour3 || 0, minute || 0, second || 0, millisec);
        const tz = match[8];
        if (tz && tz !== "Z") {
          let d = parseSexagesimal(tz, false);
          if (Math.abs(d) < 30)
            d *= 60;
          date -= 6e4 * d;
        }
        return new Date(date);
      },
      stringify: ({ value }) => value?.toISOString().replace(/(T00:00:00)?\.000Z$/, "") ?? ""
    };
    exports.floatTime = floatTime;
    exports.intTime = intTime;
    exports.timestamp = timestamp;
  }
});

// node_modules/yaml/dist/schema/yaml-1.1/schema.js
var require_schema3 = __commonJS({
  "node_modules/yaml/dist/schema/yaml-1.1/schema.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var binary = require_binary();
    var bool = require_bool2();
    var float = require_float2();
    var int = require_int2();
    var merge = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var set = require_set();
    var timestamp = require_timestamp();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.trueTag,
      bool.falseTag,
      int.intBin,
      int.intOct,
      int.int,
      int.intHex,
      float.floatNaN,
      float.floatExp,
      float.float,
      binary.binary,
      merge.merge,
      omap.omap,
      pairs.pairs,
      set.set,
      timestamp.intTime,
      timestamp.floatTime,
      timestamp.timestamp
    ];
    exports.schema = schema;
  }
});

// node_modules/yaml/dist/schema/tags.js
var require_tags = __commonJS({
  "node_modules/yaml/dist/schema/tags.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int = require_int();
    var schema = require_schema();
    var schema$1 = require_schema2();
    var binary = require_binary();
    var merge = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var schema$2 = require_schema3();
    var set = require_set();
    var timestamp = require_timestamp();
    var schemas = /* @__PURE__ */ new Map([
      ["core", schema.schema],
      ["failsafe", [map.map, seq.seq, string.string]],
      ["json", schema$1.schema],
      ["yaml11", schema$2.schema],
      ["yaml-1.1", schema$2.schema]
    ]);
    var tagsByName = {
      binary: binary.binary,
      bool: bool.boolTag,
      float: float.float,
      floatExp: float.floatExp,
      floatNaN: float.floatNaN,
      floatTime: timestamp.floatTime,
      int: int.int,
      intHex: int.intHex,
      intOct: int.intOct,
      intTime: timestamp.intTime,
      map: map.map,
      merge: merge.merge,
      null: _null.nullTag,
      omap: omap.omap,
      pairs: pairs.pairs,
      seq: seq.seq,
      set: set.set,
      timestamp: timestamp.timestamp
    };
    var coreKnownTags = {
      "tag:yaml.org,2002:binary": binary.binary,
      "tag:yaml.org,2002:merge": merge.merge,
      "tag:yaml.org,2002:omap": omap.omap,
      "tag:yaml.org,2002:pairs": pairs.pairs,
      "tag:yaml.org,2002:set": set.set,
      "tag:yaml.org,2002:timestamp": timestamp.timestamp
    };
    function getTags(customTags, schemaName, addMergeTag) {
      const schemaTags = schemas.get(schemaName);
      if (schemaTags && !customTags) {
        return addMergeTag && !schemaTags.includes(merge.merge) ? schemaTags.concat(merge.merge) : schemaTags.slice();
      }
      let tags = schemaTags;
      if (!tags) {
        if (Array.isArray(customTags))
          tags = [];
        else {
          const keys = Array.from(schemas.keys()).filter((key) => key !== "yaml11").map((key) => JSON.stringify(key)).join(", ");
          throw new Error(`Unknown schema "${schemaName}"; use one of ${keys} or define customTags array`);
        }
      }
      if (Array.isArray(customTags)) {
        for (const tag of customTags)
          tags = tags.concat(tag);
      } else if (typeof customTags === "function") {
        tags = customTags(tags.slice());
      }
      if (addMergeTag)
        tags = tags.concat(merge.merge);
      return tags.reduce((tags2, tag) => {
        const tagObj = typeof tag === "string" ? tagsByName[tag] : tag;
        if (!tagObj) {
          const tagName = JSON.stringify(tag);
          const keys = Object.keys(tagsByName).map((key) => JSON.stringify(key)).join(", ");
          throw new Error(`Unknown custom tag ${tagName}; use one of ${keys}`);
        }
        if (!tags2.includes(tagObj))
          tags2.push(tagObj);
        return tags2;
      }, []);
    }
    exports.coreKnownTags = coreKnownTags;
    exports.getTags = getTags;
  }
});

// node_modules/yaml/dist/schema/Schema.js
var require_Schema = __commonJS({
  "node_modules/yaml/dist/schema/Schema.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var map = require_map();
    var seq = require_seq();
    var string = require_string();
    var tags = require_tags();
    var sortMapEntriesByKey = (a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
    var Schema = class _Schema {
      constructor({ compat, customTags, merge, resolveKnownTags, schema, sortMapEntries, toStringDefaults }) {
        this.compat = Array.isArray(compat) ? tags.getTags(compat, "compat") : compat ? tags.getTags(null, compat) : null;
        this.name = typeof schema === "string" && schema || "core";
        this.knownTags = resolveKnownTags ? tags.coreKnownTags : {};
        this.tags = tags.getTags(customTags, this.name, merge);
        this.toStringOptions = toStringDefaults ?? null;
        Object.defineProperty(this, identity2.MAP, { value: map.map });
        Object.defineProperty(this, identity2.SCALAR, { value: string.string });
        Object.defineProperty(this, identity2.SEQ, { value: seq.seq });
        this.sortMapEntries = typeof sortMapEntries === "function" ? sortMapEntries : sortMapEntries === true ? sortMapEntriesByKey : null;
      }
      clone() {
        const copy = Object.create(_Schema.prototype, Object.getOwnPropertyDescriptors(this));
        copy.tags = this.tags.slice();
        return copy;
      }
    };
    exports.Schema = Schema;
  }
});

// node_modules/yaml/dist/stringify/stringifyDocument.js
var require_stringifyDocument = __commonJS({
  "node_modules/yaml/dist/stringify/stringifyDocument.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var stringify9 = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyDocument(doc, options2) {
      const lines2 = [];
      let hasDirectives = options2.directives === true;
      if (options2.directives !== false && doc.directives) {
        const dir = doc.directives.toString(doc);
        if (dir) {
          lines2.push(dir);
          hasDirectives = true;
        } else if (doc.directives.docStart)
          hasDirectives = true;
      }
      if (hasDirectives)
        lines2.push("---");
      const ctx = stringify9.createStringifyContext(doc, options2);
      const { commentString } = ctx.options;
      if (doc.commentBefore) {
        if (lines2.length !== 1)
          lines2.unshift("");
        const cs = commentString(doc.commentBefore);
        lines2.unshift(stringifyComment.indentComment(cs, ""));
      }
      let chompKeep = false;
      let contentComment = null;
      if (doc.contents) {
        if (identity2.isNode(doc.contents)) {
          if (doc.contents.spaceBefore && hasDirectives)
            lines2.push("");
          if (doc.contents.commentBefore) {
            const cs = commentString(doc.contents.commentBefore);
            lines2.push(stringifyComment.indentComment(cs, ""));
          }
          ctx.forceBlockIndent = !!doc.comment;
          contentComment = doc.contents.comment;
        }
        const onChompKeep = contentComment ? void 0 : () => chompKeep = true;
        let body2 = stringify9.stringify(doc.contents, ctx, () => contentComment = null, onChompKeep);
        if (contentComment)
          body2 += stringifyComment.lineComment(body2, "", commentString(contentComment));
        if ((body2[0] === "|" || body2[0] === ">") && lines2[lines2.length - 1] === "---") {
          lines2[lines2.length - 1] = `--- ${body2}`;
        } else
          lines2.push(body2);
      } else {
        lines2.push(stringify9.stringify(doc.contents, ctx));
      }
      if (doc.directives?.docEnd) {
        if (doc.comment) {
          const cs = commentString(doc.comment);
          if (cs.includes("\n")) {
            lines2.push("...");
            lines2.push(stringifyComment.indentComment(cs, ""));
          } else {
            lines2.push(`... ${cs}`);
          }
        } else {
          lines2.push("...");
        }
      } else {
        let dc = doc.comment;
        if (dc && chompKeep)
          dc = dc.replace(/^\n+/, "");
        if (dc) {
          if ((!chompKeep || contentComment) && lines2[lines2.length - 1] !== "")
            lines2.push("");
          lines2.push(stringifyComment.indentComment(commentString(dc), ""));
        }
      }
      return lines2.join("\n") + "\n";
    }
    exports.stringifyDocument = stringifyDocument;
  }
});

// node_modules/yaml/dist/doc/Document.js
var require_Document = __commonJS({
  "node_modules/yaml/dist/doc/Document.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var Collection = require_Collection();
    var identity2 = require_identity();
    var Pair = require_Pair();
    var toJS = require_toJS();
    var Schema = require_Schema();
    var stringifyDocument = require_stringifyDocument();
    var anchors = require_anchors();
    var applyReviver = require_applyReviver();
    var createNode = require_createNode();
    var directives = require_directives();
    var Document = class _Document {
      constructor(value, replacer, options2) {
        this.commentBefore = null;
        this.comment = null;
        this.errors = [];
        this.warnings = [];
        Object.defineProperty(this, identity2.NODE_TYPE, { value: identity2.DOC });
        let _replacer = null;
        if (typeof replacer === "function" || Array.isArray(replacer)) {
          _replacer = replacer;
        } else if (options2 === void 0 && replacer) {
          options2 = replacer;
          replacer = void 0;
        }
        const opt = Object.assign({
          intAsBigInt: false,
          keepSourceTokens: false,
          logLevel: "warn",
          prettyErrors: true,
          strict: true,
          stringKeys: false,
          uniqueKeys: true,
          version: "1.2"
        }, options2);
        this.options = opt;
        let { version } = opt;
        if (options2?._directives) {
          this.directives = options2._directives.atDocument();
          if (this.directives.yaml.explicit)
            version = this.directives.yaml.version;
        } else
          this.directives = new directives.Directives({ version });
        this.setSchema(version, options2);
        this.contents = value === void 0 ? null : this.createNode(value, _replacer, options2);
      }
      /**
       * Create a deep copy of this Document and its contents.
       *
       * Custom Node values that inherit from `Object` still refer to their original instances.
       */
      clone() {
        const copy = Object.create(_Document.prototype, {
          [identity2.NODE_TYPE]: { value: identity2.DOC }
        });
        copy.commentBefore = this.commentBefore;
        copy.comment = this.comment;
        copy.errors = this.errors.slice();
        copy.warnings = this.warnings.slice();
        copy.options = Object.assign({}, this.options);
        if (this.directives)
          copy.directives = this.directives.clone();
        copy.schema = this.schema.clone();
        copy.contents = identity2.isNode(this.contents) ? this.contents.clone(copy.schema) : this.contents;
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /** Adds a value to the document. */
      add(value) {
        if (assertCollection(this.contents))
          this.contents.add(value);
      }
      /** Adds a value to the document. */
      addIn(path, value) {
        if (assertCollection(this.contents))
          this.contents.addIn(path, value);
      }
      /**
       * Create a new `Alias` node, ensuring that the target `node` has the required anchor.
       *
       * If `node` already has an anchor, `name` is ignored.
       * Otherwise, the `node.anchor` value will be set to `name`,
       * or if an anchor with that name is already present in the document,
       * `name` will be used as a prefix for a new unique anchor.
       * If `name` is undefined, the generated anchor will use 'a' as a prefix.
       */
      createAlias(node, name2) {
        if (!node.anchor) {
          const prev = anchors.anchorNames(this);
          node.anchor = // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          !name2 || prev.has(name2) ? anchors.findNewAnchor(name2 || "a", prev) : name2;
        }
        return new Alias.Alias(node.anchor);
      }
      createNode(value, replacer, options2) {
        let _replacer = void 0;
        if (typeof replacer === "function") {
          value = replacer.call({ "": value }, "", value);
          _replacer = replacer;
        } else if (Array.isArray(replacer)) {
          const keyToStr = (v) => typeof v === "number" || v instanceof String || v instanceof Number;
          const asStr = replacer.filter(keyToStr).map(String);
          if (asStr.length > 0)
            replacer = replacer.concat(asStr);
          _replacer = replacer;
        } else if (options2 === void 0 && replacer) {
          options2 = replacer;
          replacer = void 0;
        }
        const { aliasDuplicateObjects, anchorPrefix, flow, keepUndefined, onTagObj, tag } = options2 ?? {};
        const { onAnchor, setAnchors, sourceObjects } = anchors.createNodeAnchors(
          this,
          // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          anchorPrefix || "a"
        );
        const ctx = {
          aliasDuplicateObjects: aliasDuplicateObjects ?? true,
          keepUndefined: keepUndefined ?? false,
          onAnchor,
          onTagObj,
          replacer: _replacer,
          schema: this.schema,
          sourceObjects
        };
        const node = createNode.createNode(value, tag, ctx);
        if (flow && identity2.isCollection(node))
          node.flow = true;
        setAnchors();
        return node;
      }
      /**
       * Convert a key and a value into a `Pair` using the current schema,
       * recursively wrapping all values as `Scalar` or `Collection` nodes.
       */
      createPair(key, value, options2 = {}) {
        const k = this.createNode(key, null, options2);
        const v = this.createNode(value, null, options2);
        return new Pair.Pair(k, v);
      }
      /**
       * Removes a value from the document.
       * @returns `true` if the item was found and removed.
       */
      delete(key) {
        return assertCollection(this.contents) ? this.contents.delete(key) : false;
      }
      /**
       * Removes a value from the document.
       * @returns `true` if the item was found and removed.
       */
      deleteIn(path) {
        if (Collection.isEmptyPath(path)) {
          if (this.contents == null)
            return false;
          this.contents = null;
          return true;
        }
        return assertCollection(this.contents) ? this.contents.deleteIn(path) : false;
      }
      /**
       * Returns item at `key`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      get(key, keepScalar) {
        return identity2.isCollection(this.contents) ? this.contents.get(key, keepScalar) : void 0;
      }
      /**
       * Returns item at `path`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      getIn(path, keepScalar) {
        if (Collection.isEmptyPath(path))
          return !keepScalar && identity2.isScalar(this.contents) ? this.contents.value : this.contents;
        return identity2.isCollection(this.contents) ? this.contents.getIn(path, keepScalar) : void 0;
      }
      /**
       * Checks if the document includes a value with the key `key`.
       */
      has(key) {
        return identity2.isCollection(this.contents) ? this.contents.has(key) : false;
      }
      /**
       * Checks if the document includes a value at `path`.
       */
      hasIn(path) {
        if (Collection.isEmptyPath(path))
          return this.contents !== void 0;
        return identity2.isCollection(this.contents) ? this.contents.hasIn(path) : false;
      }
      /**
       * Sets a value in this document. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      set(key, value) {
        if (this.contents == null) {
          this.contents = Collection.collectionFromPath(this.schema, [key], value);
        } else if (assertCollection(this.contents)) {
          this.contents.set(key, value);
        }
      }
      /**
       * Sets a value in this document. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      setIn(path, value) {
        if (Collection.isEmptyPath(path)) {
          this.contents = value;
        } else if (this.contents == null) {
          this.contents = Collection.collectionFromPath(this.schema, Array.from(path), value);
        } else if (assertCollection(this.contents)) {
          this.contents.setIn(path, value);
        }
      }
      /**
       * Change the YAML version and schema used by the document.
       * A `null` version disables support for directives, explicit tags, anchors, and aliases.
       * It also requires the `schema` option to be given as a `Schema` instance value.
       *
       * Overrides all previously set schema options.
       */
      setSchema(version, options2 = {}) {
        if (typeof version === "number")
          version = String(version);
        let opt;
        switch (version) {
          case "1.1":
            if (this.directives)
              this.directives.yaml.version = "1.1";
            else
              this.directives = new directives.Directives({ version: "1.1" });
            opt = { resolveKnownTags: false, schema: "yaml-1.1" };
            break;
          case "1.2":
          case "next":
            if (this.directives)
              this.directives.yaml.version = version;
            else
              this.directives = new directives.Directives({ version });
            opt = { resolveKnownTags: true, schema: "core" };
            break;
          case null:
            if (this.directives)
              delete this.directives;
            opt = null;
            break;
          default: {
            const sv = JSON.stringify(version);
            throw new Error(`Expected '1.1', '1.2' or null as first argument, but found: ${sv}`);
          }
        }
        if (options2.schema instanceof Object)
          this.schema = options2.schema;
        else if (opt)
          this.schema = new Schema.Schema(Object.assign(opt, options2));
        else
          throw new Error(`With a null YAML version, the { schema: Schema } option is required`);
      }
      // json & jsonArg are only used from toJSON()
      toJS({ json, jsonArg, mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc: this,
          keep: !json,
          mapAsMap: mapAsMap === true,
          mapKeyWarned: false,
          maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
        };
        const res = toJS.toJS(this.contents, jsonArg ?? "", ctx);
        if (typeof onAnchor === "function")
          for (const { count, res: res2 } of ctx.anchors.values())
            onAnchor(res2, count);
        return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
      }
      /**
       * A JSON representation of the document `contents`.
       *
       * @param jsonArg Used by `JSON.stringify` to indicate the array index or
       *   property name.
       */
      toJSON(jsonArg, onAnchor) {
        return this.toJS({ json: true, jsonArg, mapAsMap: false, onAnchor });
      }
      /** A YAML representation of the document. */
      toString(options2 = {}) {
        if (this.errors.length > 0)
          throw new Error("Document with errors cannot be stringified");
        if ("indent" in options2 && (!Number.isInteger(options2.indent) || Number(options2.indent) <= 0)) {
          const s = JSON.stringify(options2.indent);
          throw new Error(`"indent" option must be a positive integer, not ${s}`);
        }
        return stringifyDocument.stringifyDocument(this, options2);
      }
    };
    function assertCollection(contents) {
      if (identity2.isCollection(contents))
        return true;
      throw new Error("Expected a YAML collection as document contents");
    }
    exports.Document = Document;
  }
});

// node_modules/yaml/dist/errors.js
var require_errors = __commonJS({
  "node_modules/yaml/dist/errors.js"(exports) {
    "use strict";
    var YAMLError = class extends Error {
      constructor(name2, pos, code2, message) {
        super();
        this.name = name2;
        this.code = code2;
        this.message = message;
        this.pos = pos;
      }
    };
    var YAMLParseError = class extends YAMLError {
      constructor(pos, code2, message) {
        super("YAMLParseError", pos, code2, message);
      }
    };
    var YAMLWarning = class extends YAMLError {
      constructor(pos, code2, message) {
        super("YAMLWarning", pos, code2, message);
      }
    };
    var prettifyError = (src, lc) => (error) => {
      if (error.pos[0] === -1)
        return;
      error.linePos = error.pos.map((pos) => lc.linePos(pos));
      const { line: line2, col } = error.linePos[0];
      error.message += ` at line ${line2}, column ${col}`;
      let ci = col - 1;
      let lineStr = src.substring(lc.lineStarts[line2 - 1], lc.lineStarts[line2]).replace(/[\n\r]+$/, "");
      if (ci >= 60 && lineStr.length > 80) {
        const trimStart = Math.min(ci - 39, lineStr.length - 79);
        lineStr = "\u2026" + lineStr.substring(trimStart);
        ci -= trimStart - 1;
      }
      if (lineStr.length > 80)
        lineStr = lineStr.substring(0, 79) + "\u2026";
      if (line2 > 1 && /^ *$/.test(lineStr.substring(0, ci))) {
        let prev = src.substring(lc.lineStarts[line2 - 2], lc.lineStarts[line2 - 1]);
        if (prev.length > 80)
          prev = prev.substring(0, 79) + "\u2026\n";
        lineStr = prev + lineStr;
      }
      if (/[^ ]/.test(lineStr)) {
        let count = 1;
        const end = error.linePos[1];
        if (end?.line === line2 && end.col > col) {
          count = Math.max(1, Math.min(end.col - col, 80 - ci));
        }
        const pointer = " ".repeat(ci) + "^".repeat(count);
        error.message += `:

${lineStr}
${pointer}
`;
      }
    };
    exports.YAMLError = YAMLError;
    exports.YAMLParseError = YAMLParseError;
    exports.YAMLWarning = YAMLWarning;
    exports.prettifyError = prettifyError;
  }
});

// node_modules/yaml/dist/compose/resolve-props.js
var require_resolve_props = __commonJS({
  "node_modules/yaml/dist/compose/resolve-props.js"(exports) {
    "use strict";
    function resolveProps(tokens, { flow, indicator, next, offset, onError, parentIndent, startOnNewline }) {
      let spaceBefore = false;
      let atNewline = startOnNewline;
      let hasSpace = startOnNewline;
      let comment = "";
      let commentSep = "";
      let hasNewline = false;
      let reqSpace = false;
      let tab = null;
      let anchor = null;
      let tag = null;
      let newlineAfterProp = null;
      let comma = null;
      let found = null;
      let start = null;
      for (const token of tokens) {
        if (reqSpace) {
          if (token.type !== "space" && token.type !== "newline" && token.type !== "comma")
            onError(token.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
          reqSpace = false;
        }
        if (tab) {
          if (atNewline && token.type !== "comment" && token.type !== "newline") {
            onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
          }
          tab = null;
        }
        switch (token.type) {
          case "space":
            if (!flow && (indicator !== "doc-start" || next?.type !== "flow-collection") && token.source.includes("	")) {
              tab = token;
            }
            hasSpace = true;
            break;
          case "comment": {
            if (!hasSpace)
              onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
            const cb = token.source.substring(1) || " ";
            if (!comment)
              comment = cb;
            else
              comment += commentSep + cb;
            commentSep = "";
            atNewline = false;
            break;
          }
          case "newline":
            if (atNewline) {
              if (comment)
                comment += token.source;
              else if (!found || indicator !== "seq-item-ind")
                spaceBefore = true;
            } else
              commentSep += token.source;
            atNewline = true;
            hasNewline = true;
            if (anchor || tag)
              newlineAfterProp = token;
            hasSpace = true;
            break;
          case "anchor":
            if (anchor)
              onError(token, "MULTIPLE_ANCHORS", "A node can have at most one anchor");
            if (token.source.endsWith(":"))
              onError(token.offset + token.source.length - 1, "BAD_ALIAS", "Anchor ending in : is ambiguous", true);
            anchor = token;
            start ?? (start = token.offset);
            atNewline = false;
            hasSpace = false;
            reqSpace = true;
            break;
          case "tag": {
            if (tag)
              onError(token, "MULTIPLE_TAGS", "A node can have at most one tag");
            tag = token;
            start ?? (start = token.offset);
            atNewline = false;
            hasSpace = false;
            reqSpace = true;
            break;
          }
          case indicator:
            if (anchor || tag)
              onError(token, "BAD_PROP_ORDER", `Anchors and tags must be after the ${token.source} indicator`);
            if (found)
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.source} in ${flow ?? "collection"}`);
            found = token;
            atNewline = indicator === "seq-item-ind" || indicator === "explicit-key-ind";
            hasSpace = false;
            break;
          case "comma":
            if (flow) {
              if (comma)
                onError(token, "UNEXPECTED_TOKEN", `Unexpected , in ${flow}`);
              comma = token;
              atNewline = false;
              hasSpace = false;
              break;
            }
          // else fallthrough
          default:
            onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.type} token`);
            atNewline = false;
            hasSpace = false;
        }
      }
      const last = tokens[tokens.length - 1];
      const end = last ? last.offset + last.source.length : offset;
      if (reqSpace && next && next.type !== "space" && next.type !== "newline" && next.type !== "comma" && (next.type !== "scalar" || next.source !== "")) {
        onError(next.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
      }
      if (tab && (atNewline && tab.indent <= parentIndent || next?.type === "block-map" || next?.type === "block-seq"))
        onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
      return {
        comma,
        found,
        spaceBefore,
        comment,
        hasNewline,
        anchor,
        tag,
        newlineAfterProp,
        end,
        start: start ?? end
      };
    }
    exports.resolveProps = resolveProps;
  }
});

// node_modules/yaml/dist/compose/util-contains-newline.js
var require_util_contains_newline = __commonJS({
  "node_modules/yaml/dist/compose/util-contains-newline.js"(exports) {
    "use strict";
    function containsNewline(key) {
      if (!key)
        return null;
      switch (key.type) {
        case "alias":
        case "scalar":
        case "double-quoted-scalar":
        case "single-quoted-scalar":
          if (key.source.includes("\n"))
            return true;
          if (key.end) {
            for (const st of key.end)
              if (st.type === "newline")
                return true;
          }
          return false;
        case "flow-collection":
          for (const it of key.items) {
            for (const st of it.start)
              if (st.type === "newline")
                return true;
            if (it.sep) {
              for (const st of it.sep)
                if (st.type === "newline")
                  return true;
            }
            if (containsNewline(it.key) || containsNewline(it.value))
              return true;
          }
          return false;
        default:
          return true;
      }
    }
    exports.containsNewline = containsNewline;
  }
});

// node_modules/yaml/dist/compose/util-flow-indent-check.js
var require_util_flow_indent_check = __commonJS({
  "node_modules/yaml/dist/compose/util-flow-indent-check.js"(exports) {
    "use strict";
    var utilContainsNewline = require_util_contains_newline();
    function flowIndentCheck(indent, fc, onError) {
      if (fc?.type === "flow-collection") {
        const end = fc.end[0];
        if (end.indent === indent && (end.source === "]" || end.source === "}") && utilContainsNewline.containsNewline(fc)) {
          const msg = "Flow end indicator should be more indented than parent";
          onError(end, "BAD_INDENT", msg, true);
        }
      }
    }
    exports.flowIndentCheck = flowIndentCheck;
  }
});

// node_modules/yaml/dist/compose/util-map-includes.js
var require_util_map_includes = __commonJS({
  "node_modules/yaml/dist/compose/util-map-includes.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    function mapIncludes(ctx, items, search) {
      const { uniqueKeys } = ctx.options;
      if (uniqueKeys === false)
        return false;
      const isEqual = typeof uniqueKeys === "function" ? uniqueKeys : (a, b) => a === b || identity2.isScalar(a) && identity2.isScalar(b) && a.value === b.value;
      return items.some((pair) => isEqual(pair.key, search));
    }
    exports.mapIncludes = mapIncludes;
  }
});

// node_modules/yaml/dist/compose/resolve-block-map.js
var require_resolve_block_map = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-map.js"(exports) {
    "use strict";
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var resolveProps = require_resolve_props();
    var utilContainsNewline = require_util_contains_newline();
    var utilFlowIndentCheck = require_util_flow_indent_check();
    var utilMapIncludes = require_util_map_includes();
    var startColMsg = "All mapping items must start at the same column";
    function resolveBlockMap({ composeNode, composeEmptyNode }, ctx, bm, onError, tag) {
      const NodeClass = tag?.nodeClass ?? YAMLMap.YAMLMap;
      const map = new NodeClass(ctx.schema);
      if (ctx.atRoot)
        ctx.atRoot = false;
      let offset = bm.offset;
      let commentEnd = null;
      for (const collItem of bm.items) {
        const { start, key, sep, value } = collItem;
        const keyProps = resolveProps.resolveProps(start, {
          indicator: "explicit-key-ind",
          next: key ?? sep?.[0],
          offset,
          onError,
          parentIndent: bm.indent,
          startOnNewline: true
        });
        const implicitKey = !keyProps.found;
        if (implicitKey) {
          if (key) {
            if (key.type === "block-seq")
              onError(offset, "BLOCK_AS_IMPLICIT_KEY", "A block sequence may not be used as an implicit map key");
            else if ("indent" in key && key.indent !== bm.indent)
              onError(offset, "BAD_INDENT", startColMsg);
          }
          if (!keyProps.anchor && !keyProps.tag && !sep) {
            commentEnd = keyProps.end;
            if (keyProps.comment) {
              if (map.comment)
                map.comment += "\n" + keyProps.comment;
              else
                map.comment = keyProps.comment;
            }
            continue;
          }
          if (keyProps.newlineAfterProp || utilContainsNewline.containsNewline(key)) {
            onError(key ?? start[start.length - 1], "MULTILINE_IMPLICIT_KEY", "Implicit keys need to be on a single line");
          }
        } else if (keyProps.found?.indent !== bm.indent) {
          onError(offset, "BAD_INDENT", startColMsg);
        }
        ctx.atKey = true;
        const keyStart = keyProps.end;
        const keyNode = key ? composeNode(ctx, key, keyProps, onError) : composeEmptyNode(ctx, keyStart, start, null, keyProps, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bm.indent, key, onError);
        ctx.atKey = false;
        if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
          onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
        const valueProps = resolveProps.resolveProps(sep ?? [], {
          indicator: "map-value-ind",
          next: value,
          offset: keyNode.range[2],
          onError,
          parentIndent: bm.indent,
          startOnNewline: !key || key.type === "block-scalar"
        });
        offset = valueProps.end;
        if (valueProps.found) {
          if (implicitKey) {
            if (value?.type === "block-map" && !valueProps.hasNewline)
              onError(offset, "BLOCK_AS_IMPLICIT_KEY", "Nested mappings are not allowed in compact mappings");
            if (ctx.options.strict && keyProps.start < valueProps.found.offset - 1024)
              onError(keyNode.range, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit block mapping key");
          }
          const valueNode = value ? composeNode(ctx, value, valueProps, onError) : composeEmptyNode(ctx, offset, sep, null, valueProps, onError);
          if (ctx.schema.compat)
            utilFlowIndentCheck.flowIndentCheck(bm.indent, value, onError);
          offset = valueNode.range[2];
          const pair = new Pair.Pair(keyNode, valueNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          map.items.push(pair);
        } else {
          if (implicitKey)
            onError(keyNode.range, "MISSING_CHAR", "Implicit map keys need to be followed by map values");
          if (valueProps.comment) {
            if (keyNode.comment)
              keyNode.comment += "\n" + valueProps.comment;
            else
              keyNode.comment = valueProps.comment;
          }
          const pair = new Pair.Pair(keyNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          map.items.push(pair);
        }
      }
      if (commentEnd && commentEnd < offset)
        onError(commentEnd, "IMPOSSIBLE", "Map comment with trailing content");
      map.range = [bm.offset, offset, commentEnd ?? offset];
      return map;
    }
    exports.resolveBlockMap = resolveBlockMap;
  }
});

// node_modules/yaml/dist/compose/resolve-block-seq.js
var require_resolve_block_seq = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-seq.js"(exports) {
    "use strict";
    var YAMLSeq = require_YAMLSeq();
    var resolveProps = require_resolve_props();
    var utilFlowIndentCheck = require_util_flow_indent_check();
    function resolveBlockSeq({ composeNode, composeEmptyNode }, ctx, bs, onError, tag) {
      const NodeClass = tag?.nodeClass ?? YAMLSeq.YAMLSeq;
      const seq = new NodeClass(ctx.schema);
      if (ctx.atRoot)
        ctx.atRoot = false;
      if (ctx.atKey)
        ctx.atKey = false;
      let offset = bs.offset;
      let commentEnd = null;
      for (const { start, value } of bs.items) {
        const props = resolveProps.resolveProps(start, {
          indicator: "seq-item-ind",
          next: value,
          offset,
          onError,
          parentIndent: bs.indent,
          startOnNewline: true
        });
        if (!props.found) {
          if (props.anchor || props.tag || value) {
            if (value?.type === "block-seq")
              onError(props.end, "BAD_INDENT", "All sequence items must start at the same column");
            else
              onError(offset, "MISSING_CHAR", "Sequence item without - indicator");
          } else {
            commentEnd = props.end;
            if (props.comment)
              seq.comment = props.comment;
            continue;
          }
        }
        const node = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, start, null, props, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bs.indent, value, onError);
        offset = node.range[2];
        seq.items.push(node);
      }
      seq.range = [bs.offset, offset, commentEnd ?? offset];
      return seq;
    }
    exports.resolveBlockSeq = resolveBlockSeq;
  }
});

// node_modules/yaml/dist/compose/resolve-end.js
var require_resolve_end = __commonJS({
  "node_modules/yaml/dist/compose/resolve-end.js"(exports) {
    "use strict";
    function resolveEnd(end, offset, reqSpace, onError) {
      let comment = "";
      if (end) {
        let hasSpace = false;
        let sep = "";
        for (const token of end) {
          const { source: source2, type } = token;
          switch (type) {
            case "space":
              hasSpace = true;
              break;
            case "comment": {
              if (reqSpace && !hasSpace)
                onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
              const cb = source2.substring(1) || " ";
              if (!comment)
                comment = cb;
              else
                comment += sep + cb;
              sep = "";
              break;
            }
            case "newline":
              if (comment)
                sep += source2;
              hasSpace = true;
              break;
            default:
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${type} at node end`);
          }
          offset += source2.length;
        }
      }
      return { comment, offset };
    }
    exports.resolveEnd = resolveEnd;
  }
});

// node_modules/yaml/dist/compose/resolve-flow-collection.js
var require_resolve_flow_collection = __commonJS({
  "node_modules/yaml/dist/compose/resolve-flow-collection.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var resolveEnd = require_resolve_end();
    var resolveProps = require_resolve_props();
    var utilContainsNewline = require_util_contains_newline();
    var utilMapIncludes = require_util_map_includes();
    var blockMsg = "Block collections are not allowed within flow collections";
    var isBlock = (token) => token && (token.type === "block-map" || token.type === "block-seq");
    function resolveFlowCollection({ composeNode, composeEmptyNode }, ctx, fc, onError, tag) {
      const isMap = fc.start.source === "{";
      const fcName = isMap ? "flow map" : "flow sequence";
      const NodeClass = tag?.nodeClass ?? (isMap ? YAMLMap.YAMLMap : YAMLSeq.YAMLSeq);
      const coll = new NodeClass(ctx.schema);
      coll.flow = true;
      const atRoot = ctx.atRoot;
      if (atRoot)
        ctx.atRoot = false;
      if (ctx.atKey)
        ctx.atKey = false;
      let offset = fc.offset + fc.start.source.length;
      for (let i = 0; i < fc.items.length; ++i) {
        const collItem = fc.items[i];
        const { start, key, sep, value } = collItem;
        const props = resolveProps.resolveProps(start, {
          flow: fcName,
          indicator: "explicit-key-ind",
          next: key ?? sep?.[0],
          offset,
          onError,
          parentIndent: fc.indent,
          startOnNewline: false
        });
        if (!props.found) {
          if (!props.anchor && !props.tag && !sep && !value) {
            if (i === 0 && props.comma)
              onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
            else if (i < fc.items.length - 1)
              onError(props.start, "UNEXPECTED_TOKEN", `Unexpected empty item in ${fcName}`);
            if (props.comment) {
              if (coll.comment)
                coll.comment += "\n" + props.comment;
              else
                coll.comment = props.comment;
            }
            offset = props.end;
            continue;
          }
          if (!isMap && ctx.options.strict && utilContainsNewline.containsNewline(key))
            onError(
              key,
              // checked by containsNewline()
              "MULTILINE_IMPLICIT_KEY",
              "Implicit keys of flow sequence pairs need to be on a single line"
            );
        }
        if (i === 0) {
          if (props.comma)
            onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
        } else {
          if (!props.comma)
            onError(props.start, "MISSING_CHAR", `Missing , between ${fcName} items`);
          if (props.comment) {
            let prevItemComment = "";
            loop: for (const st of start) {
              switch (st.type) {
                case "comma":
                case "space":
                  break;
                case "comment":
                  prevItemComment = st.source.substring(1);
                  break loop;
                default:
                  break loop;
              }
            }
            if (prevItemComment) {
              let prev = coll.items[coll.items.length - 1];
              if (identity2.isPair(prev))
                prev = prev.value ?? prev.key;
              if (prev.comment)
                prev.comment += "\n" + prevItemComment;
              else
                prev.comment = prevItemComment;
              props.comment = props.comment.substring(prevItemComment.length + 1);
            }
          }
        }
        if (!isMap && !sep && !props.found) {
          const valueNode = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, sep, null, props, onError);
          coll.items.push(valueNode);
          offset = valueNode.range[2];
          if (isBlock(value))
            onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
        } else {
          ctx.atKey = true;
          const keyStart = props.end;
          const keyNode = key ? composeNode(ctx, key, props, onError) : composeEmptyNode(ctx, keyStart, start, null, props, onError);
          if (isBlock(key))
            onError(keyNode.range, "BLOCK_IN_FLOW", blockMsg);
          ctx.atKey = false;
          const valueProps = resolveProps.resolveProps(sep ?? [], {
            flow: fcName,
            indicator: "map-value-ind",
            next: value,
            offset: keyNode.range[2],
            onError,
            parentIndent: fc.indent,
            startOnNewline: false
          });
          if (valueProps.found) {
            if (!isMap && !props.found && ctx.options.strict) {
              if (sep)
                for (const st of sep) {
                  if (st === valueProps.found)
                    break;
                  if (st.type === "newline") {
                    onError(st, "MULTILINE_IMPLICIT_KEY", "Implicit keys of flow sequence pairs need to be on a single line");
                    break;
                  }
                }
              if (props.start < valueProps.found.offset - 1024)
                onError(valueProps.found, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit flow sequence key");
            }
          } else if (value) {
            if ("source" in value && value.source?.[0] === ":")
              onError(value, "MISSING_CHAR", `Missing space after : in ${fcName}`);
            else
              onError(valueProps.start, "MISSING_CHAR", `Missing , or : between ${fcName} items`);
          }
          const valueNode = value ? composeNode(ctx, value, valueProps, onError) : valueProps.found ? composeEmptyNode(ctx, valueProps.end, sep, null, valueProps, onError) : null;
          if (valueNode) {
            if (isBlock(value))
              onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
          } else if (valueProps.comment) {
            if (keyNode.comment)
              keyNode.comment += "\n" + valueProps.comment;
            else
              keyNode.comment = valueProps.comment;
          }
          const pair = new Pair.Pair(keyNode, valueNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          if (isMap) {
            const map = coll;
            if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
              onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
            map.items.push(pair);
          } else {
            const map = new YAMLMap.YAMLMap(ctx.schema);
            map.flow = true;
            map.items.push(pair);
            const endRange = (valueNode ?? keyNode).range;
            map.range = [keyNode.range[0], endRange[1], endRange[2]];
            coll.items.push(map);
          }
          offset = valueNode ? valueNode.range[2] : valueProps.end;
        }
      }
      const expectedEnd = isMap ? "}" : "]";
      const [ce, ...ee] = fc.end;
      let cePos = offset;
      if (ce?.source === expectedEnd)
        cePos = ce.offset + ce.source.length;
      else {
        const name2 = fcName[0].toUpperCase() + fcName.substring(1);
        const msg = atRoot ? `${name2} must end with a ${expectedEnd}` : `${name2} in block collection must be sufficiently indented and end with a ${expectedEnd}`;
        onError(offset, atRoot ? "MISSING_CHAR" : "BAD_INDENT", msg);
        if (ce && ce.source.length !== 1)
          ee.unshift(ce);
      }
      if (ee.length > 0) {
        const end = resolveEnd.resolveEnd(ee, cePos, ctx.options.strict, onError);
        if (end.comment) {
          if (coll.comment)
            coll.comment += "\n" + end.comment;
          else
            coll.comment = end.comment;
        }
        coll.range = [fc.offset, cePos, end.offset];
      } else {
        coll.range = [fc.offset, cePos, cePos];
      }
      return coll;
    }
    exports.resolveFlowCollection = resolveFlowCollection;
  }
});

// node_modules/yaml/dist/compose/compose-collection.js
var require_compose_collection = __commonJS({
  "node_modules/yaml/dist/compose/compose-collection.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var resolveBlockMap = require_resolve_block_map();
    var resolveBlockSeq = require_resolve_block_seq();
    var resolveFlowCollection = require_resolve_flow_collection();
    function resolveCollection(CN, ctx, token, onError, tagName, tag) {
      const coll = token.type === "block-map" ? resolveBlockMap.resolveBlockMap(CN, ctx, token, onError, tag) : token.type === "block-seq" ? resolveBlockSeq.resolveBlockSeq(CN, ctx, token, onError, tag) : resolveFlowCollection.resolveFlowCollection(CN, ctx, token, onError, tag);
      const Coll = coll.constructor;
      if (tagName === "!" || tagName === Coll.tagName) {
        coll.tag = Coll.tagName;
        return coll;
      }
      if (tagName)
        coll.tag = tagName;
      return coll;
    }
    function composeCollection(CN, ctx, token, props, onError) {
      const tagToken = props.tag;
      const tagName = !tagToken ? null : ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg));
      if (token.type === "block-seq") {
        const { anchor, newlineAfterProp: nl } = props;
        const lastProp = anchor && tagToken ? anchor.offset > tagToken.offset ? anchor : tagToken : anchor ?? tagToken;
        if (lastProp && (!nl || nl.offset < lastProp.offset)) {
          const message = "Missing newline after block sequence props";
          onError(lastProp, "MISSING_CHAR", message);
        }
      }
      const expType = token.type === "block-map" ? "map" : token.type === "block-seq" ? "seq" : token.start.source === "{" ? "map" : "seq";
      if (!tagToken || !tagName || tagName === "!" || tagName === YAMLMap.YAMLMap.tagName && expType === "map" || tagName === YAMLSeq.YAMLSeq.tagName && expType === "seq") {
        return resolveCollection(CN, ctx, token, onError, tagName);
      }
      let tag = ctx.schema.tags.find((t) => t.tag === tagName && t.collection === expType);
      if (!tag) {
        const kt = ctx.schema.knownTags[tagName];
        if (kt?.collection === expType) {
          ctx.schema.tags.push(Object.assign({}, kt, { default: false }));
          tag = kt;
        } else {
          if (kt) {
            onError(tagToken, "BAD_COLLECTION_TYPE", `${kt.tag} used for ${expType} collection, but expects ${kt.collection ?? "scalar"}`, true);
          } else {
            onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, true);
          }
          return resolveCollection(CN, ctx, token, onError, tagName);
        }
      }
      const coll = resolveCollection(CN, ctx, token, onError, tagName, tag);
      const res = tag.resolve?.(coll, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg), ctx.options) ?? coll;
      const node = identity2.isNode(res) ? res : new Scalar.Scalar(res);
      node.range = coll.range;
      node.tag = tagName;
      if (tag?.format)
        node.format = tag.format;
      return node;
    }
    exports.composeCollection = composeCollection;
  }
});

// node_modules/yaml/dist/compose/resolve-block-scalar.js
var require_resolve_block_scalar = __commonJS({
  "node_modules/yaml/dist/compose/resolve-block-scalar.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    function resolveBlockScalar(ctx, scalar, onError) {
      const start = scalar.offset;
      const header = parseBlockScalarHeader(scalar, ctx.options.strict, onError);
      if (!header)
        return { value: "", type: null, comment: "", range: [start, start, start] };
      const type = header.mode === ">" ? Scalar.Scalar.BLOCK_FOLDED : Scalar.Scalar.BLOCK_LITERAL;
      const lines2 = scalar.source ? splitLines(scalar.source) : [];
      let chompStart = lines2.length;
      for (let i = lines2.length - 1; i >= 0; --i) {
        const content = lines2[i][1];
        if (content === "" || content === "\r")
          chompStart = i;
        else
          break;
      }
      if (chompStart === 0) {
        const value2 = header.chomp === "+" && lines2.length > 0 ? "\n".repeat(Math.max(1, lines2.length - 1)) : "";
        let end2 = start + header.length;
        if (scalar.source)
          end2 += scalar.source.length;
        return { value: value2, type, comment: header.comment, range: [start, end2, end2] };
      }
      let trimIndent = scalar.indent + header.indent;
      let offset = scalar.offset + header.length;
      let contentStart = 0;
      for (let i = 0; i < chompStart; ++i) {
        const [indent, content] = lines2[i];
        if (content === "" || content === "\r") {
          if (header.indent === 0 && indent.length > trimIndent)
            trimIndent = indent.length;
        } else {
          if (indent.length < trimIndent) {
            const message = "Block scalars with more-indented leading empty lines must use an explicit indentation indicator";
            onError(offset + indent.length, "MISSING_CHAR", message);
          }
          if (header.indent === 0)
            trimIndent = indent.length;
          contentStart = i;
          if (trimIndent === 0 && !ctx.atRoot) {
            const message = "Block scalar values in collections must be indented";
            onError(offset, "BAD_INDENT", message);
          }
          break;
        }
        offset += indent.length + content.length + 1;
      }
      for (let i = lines2.length - 1; i >= chompStart; --i) {
        if (lines2[i][0].length > trimIndent)
          chompStart = i + 1;
      }
      let value = "";
      let sep = "";
      let prevMoreIndented = false;
      for (let i = 0; i < contentStart; ++i)
        value += lines2[i][0].slice(trimIndent) + "\n";
      for (let i = contentStart; i < chompStart; ++i) {
        let [indent, content] = lines2[i];
        offset += indent.length + content.length + 1;
        const crlf = content[content.length - 1] === "\r";
        if (crlf)
          content = content.slice(0, -1);
        if (content && indent.length < trimIndent) {
          const src = header.indent ? "explicit indentation indicator" : "first line";
          const message = `Block scalar lines must not be less indented than their ${src}`;
          onError(offset - content.length - (crlf ? 2 : 1), "BAD_INDENT", message);
          indent = "";
        }
        if (type === Scalar.Scalar.BLOCK_LITERAL) {
          value += sep + indent.slice(trimIndent) + content;
          sep = "\n";
        } else if (indent.length > trimIndent || content[0] === "	") {
          if (sep === " ")
            sep = "\n";
          else if (!prevMoreIndented && sep === "\n")
            sep = "\n\n";
          value += sep + indent.slice(trimIndent) + content;
          sep = "\n";
          prevMoreIndented = true;
        } else if (content === "") {
          if (sep === "\n")
            value += "\n";
          else
            sep = "\n";
        } else {
          value += sep + content;
          sep = " ";
          prevMoreIndented = false;
        }
      }
      switch (header.chomp) {
        case "-":
          break;
        case "+":
          for (let i = chompStart; i < lines2.length; ++i)
            value += "\n" + lines2[i][0].slice(trimIndent);
          if (value[value.length - 1] !== "\n")
            value += "\n";
          break;
        default:
          value += "\n";
      }
      const end = start + header.length + scalar.source.length;
      return { value, type, comment: header.comment, range: [start, end, end] };
    }
    function parseBlockScalarHeader({ offset, props }, strict, onError) {
      if (props[0].type !== "block-scalar-header") {
        onError(props[0], "IMPOSSIBLE", "Block scalar header not found");
        return null;
      }
      const { source: source2 } = props[0];
      const mode = source2[0];
      let indent = 0;
      let chomp = "";
      let error = -1;
      for (let i = 1; i < source2.length; ++i) {
        const ch = source2[i];
        if (!chomp && (ch === "-" || ch === "+"))
          chomp = ch;
        else {
          const n3 = Number(ch);
          if (!indent && n3)
            indent = n3;
          else if (error === -1)
            error = offset + i;
        }
      }
      if (error !== -1)
        onError(error, "UNEXPECTED_TOKEN", `Block scalar header includes extra characters: ${source2}`);
      let hasSpace = false;
      let comment = "";
      let length = source2.length;
      for (let i = 1; i < props.length; ++i) {
        const token = props[i];
        switch (token.type) {
          case "space":
            hasSpace = true;
          // fallthrough
          case "newline":
            length += token.source.length;
            break;
          case "comment":
            if (strict && !hasSpace) {
              const message = "Comments must be separated from other tokens by white space characters";
              onError(token, "MISSING_CHAR", message);
            }
            length += token.source.length;
            comment = token.source.substring(1);
            break;
          case "error":
            onError(token, "UNEXPECTED_TOKEN", token.message);
            length += token.source.length;
            break;
          /* istanbul ignore next should not happen */
          default: {
            const message = `Unexpected token in block scalar header: ${token.type}`;
            onError(token, "UNEXPECTED_TOKEN", message);
            const ts = token.source;
            if (ts && typeof ts === "string")
              length += ts.length;
          }
        }
      }
      return { mode, indent, chomp, comment, length };
    }
    function splitLines(source2) {
      const split = source2.split(/\n( *)/);
      const first = split[0];
      const m = first.match(/^( *)/);
      const line0 = m?.[1] ? [m[1], first.slice(m[1].length)] : ["", first];
      const lines2 = [line0];
      for (let i = 1; i < split.length; i += 2)
        lines2.push([split[i], split[i + 1]]);
      return lines2;
    }
    exports.resolveBlockScalar = resolveBlockScalar;
  }
});

// node_modules/yaml/dist/compose/resolve-flow-scalar.js
var require_resolve_flow_scalar = __commonJS({
  "node_modules/yaml/dist/compose/resolve-flow-scalar.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var resolveEnd = require_resolve_end();
    function resolveFlowScalar(scalar, strict, onError) {
      const { offset, type, source: source2, end } = scalar;
      let _type;
      let value;
      const _onError = (rel, code2, msg) => onError(offset + rel, code2, msg);
      switch (type) {
        case "scalar":
          _type = Scalar.Scalar.PLAIN;
          value = plainValue(source2, _onError);
          break;
        case "single-quoted-scalar":
          _type = Scalar.Scalar.QUOTE_SINGLE;
          value = singleQuotedValue(source2, _onError);
          break;
        case "double-quoted-scalar":
          _type = Scalar.Scalar.QUOTE_DOUBLE;
          value = doubleQuotedValue(source2, _onError);
          break;
        /* istanbul ignore next should not happen */
        default:
          onError(scalar, "UNEXPECTED_TOKEN", `Expected a flow scalar value, but found: ${type}`);
          return {
            value: "",
            type: null,
            comment: "",
            range: [offset, offset + source2.length, offset + source2.length]
          };
      }
      const valueEnd = offset + source2.length;
      const re = resolveEnd.resolveEnd(end, valueEnd, strict, onError);
      return {
        value,
        type: _type,
        comment: re.comment,
        range: [offset, valueEnd, re.offset]
      };
    }
    function plainValue(source2, onError) {
      let badChar = "";
      switch (source2[0]) {
        /* istanbul ignore next should not happen */
        case "	":
          badChar = "a tab character";
          break;
        case ",":
          badChar = "flow indicator character ,";
          break;
        case "%":
          badChar = "directive indicator character %";
          break;
        case "|":
        case ">": {
          badChar = `block scalar indicator ${source2[0]}`;
          break;
        }
        case "@":
        case "`": {
          badChar = `reserved character ${source2[0]}`;
          break;
        }
      }
      if (badChar)
        onError(0, "BAD_SCALAR_START", `Plain value cannot start with ${badChar}`);
      return unfoldLines(source2);
    }
    function singleQuotedValue(source2, onError) {
      if (source2[source2.length - 1] !== "'" || source2.length === 1)
        onError(source2.length, "MISSING_CHAR", "Missing closing 'quote");
      return unfoldLines(source2.slice(1, -1)).replace(/''/g, "'");
    }
    function unfoldLines(source2) {
      const line2 = /(.*?)\r?\n/sy;
      let match = line2.exec(source2);
      if (!match)
        return source2;
      let trimEnd, trimBoth;
      try {
        trimEnd = new RegExp("(?<![ 	])[ 	]+$");
        trimBoth = new RegExp("^[ 	]+|(?<![ 	])[ 	]+$", "g");
      } catch {
        trimEnd = /[ \t]+$/;
        trimBoth = /^[ \t]+|[ \t]+$/g;
      }
      let res = match[1].replace(trimEnd, "");
      let sep = " ";
      let pos = line2.lastIndex;
      while (match = line2.exec(source2)) {
        const lm = match[1].replace(trimBoth, "");
        if (lm === "") {
          if (sep === "\n")
            res += sep;
          else
            sep = "\n";
        } else {
          res += sep + lm;
          sep = " ";
        }
        pos = line2.lastIndex;
      }
      const last = /[ \t]*(.*)/sy;
      last.lastIndex = pos;
      match = last.exec(source2);
      return res + sep + (match?.[1] ?? "");
    }
    function doubleQuotedValue(source2, onError) {
      let res = "";
      for (let i = 1; i < source2.length - 1; ++i) {
        const ch = source2[i];
        if (ch === "\r" && source2[i + 1] === "\n")
          continue;
        if (ch === "\n") {
          const { fold: fold2, offset } = foldNewline(source2, i);
          res += fold2;
          i = offset;
        } else if (ch === "\\") {
          let next = source2[++i];
          const cc = escapeCodes[next];
          if (cc)
            res += cc;
          else if (next === "\n") {
            next = source2[i + 1];
            while (next === " " || next === "	")
              next = source2[++i + 1];
          } else if (next === "\r" && source2[i + 1] === "\n") {
            next = source2[++i + 1];
            while (next === " " || next === "	")
              next = source2[++i + 1];
          } else if (next === "x" || next === "u" || next === "U") {
            const length = next === "x" ? 2 : next === "u" ? 4 : 8;
            res += parseCharCode(source2, i + 1, length, onError);
            i += length;
          } else {
            const raw = source2.substr(i - 1, 2);
            onError(i - 1, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
            res += raw;
          }
        } else if (ch === " " || ch === "	") {
          const wsStart = i;
          let next = source2[i + 1];
          while (next === " " || next === "	")
            next = source2[++i + 1];
          if (next !== "\n" && !(next === "\r" && source2[i + 2] === "\n"))
            res += i > wsStart ? source2.slice(wsStart, i + 1) : ch;
        } else {
          res += ch;
        }
      }
      if (source2[source2.length - 1] !== '"' || source2.length === 1)
        onError(source2.length, "MISSING_CHAR", 'Missing closing "quote');
      return res;
    }
    function foldNewline(source2, offset) {
      let fold2 = "";
      let ch = source2[offset + 1];
      while (ch === " " || ch === "	" || ch === "\n" || ch === "\r") {
        if (ch === "\r" && source2[offset + 2] !== "\n")
          break;
        if (ch === "\n")
          fold2 += "\n";
        offset += 1;
        ch = source2[offset + 1];
      }
      if (!fold2)
        fold2 = " ";
      return { fold: fold2, offset };
    }
    var escapeCodes = {
      "0": "\0",
      // null character
      a: "\x07",
      // bell character
      b: "\b",
      // backspace
      e: "\x1B",
      // escape character
      f: "\f",
      // form feed
      n: "\n",
      // line feed
      r: "\r",
      // carriage return
      t: "	",
      // horizontal tab
      v: "\v",
      // vertical tab
      N: "\x85",
      // Unicode next line
      _: "\xA0",
      // Unicode non-breaking space
      L: "\u2028",
      // Unicode line separator
      P: "\u2029",
      // Unicode paragraph separator
      " ": " ",
      '"': '"',
      "/": "/",
      "\\": "\\",
      "	": "	"
    };
    function parseCharCode(source2, offset, length, onError) {
      const cc = source2.substr(offset, length);
      const ok = cc.length === length && /^[0-9a-fA-F]+$/.test(cc);
      const code2 = ok ? parseInt(cc, 16) : NaN;
      try {
        return String.fromCodePoint(code2);
      } catch {
        const raw = source2.substr(offset - 2, length + 2);
        onError(offset - 2, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
        return raw;
      }
    }
    exports.resolveFlowScalar = resolveFlowScalar;
  }
});

// node_modules/yaml/dist/compose/compose-scalar.js
var require_compose_scalar = __commonJS({
  "node_modules/yaml/dist/compose/compose-scalar.js"(exports) {
    "use strict";
    var identity2 = require_identity();
    var Scalar = require_Scalar();
    var resolveBlockScalar = require_resolve_block_scalar();
    var resolveFlowScalar = require_resolve_flow_scalar();
    function composeScalar(ctx, token, tagToken, onError) {
      const { value, type, comment, range } = token.type === "block-scalar" ? resolveBlockScalar.resolveBlockScalar(ctx, token, onError) : resolveFlowScalar.resolveFlowScalar(token, ctx.options.strict, onError);
      const tagName = tagToken ? ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg)) : null;
      let tag;
      if (ctx.options.stringKeys && ctx.atKey) {
        tag = ctx.schema[identity2.SCALAR];
      } else if (tagName)
        tag = findScalarTagByName(ctx.schema, value, tagName, tagToken, onError);
      else if (token.type === "scalar")
        tag = findScalarTagByTest(ctx, value, token, onError);
      else
        tag = ctx.schema[identity2.SCALAR];
      let scalar;
      try {
        const res = tag.resolve(value, (msg) => onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg), ctx.options);
        scalar = identity2.isScalar(res) ? res : new Scalar.Scalar(res);
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg);
        scalar = new Scalar.Scalar(value);
      }
      scalar.range = range;
      scalar.source = value;
      if (type)
        scalar.type = type;
      if (tagName)
        scalar.tag = tagName;
      if (tag.format)
        scalar.format = tag.format;
      if (comment)
        scalar.comment = comment;
      return scalar;
    }
    function findScalarTagByName(schema, value, tagName, tagToken, onError) {
      if (tagName === "!")
        return schema[identity2.SCALAR];
      const matchWithTest = [];
      for (const tag of schema.tags) {
        if (!tag.collection && tag.tag === tagName) {
          if (tag.default && tag.test)
            matchWithTest.push(tag);
          else
            return tag;
        }
      }
      for (const tag of matchWithTest)
        if (tag.test?.test(value))
          return tag;
      const kt = schema.knownTags[tagName];
      if (kt && !kt.collection) {
        schema.tags.push(Object.assign({}, kt, { default: false, test: void 0 }));
        return kt;
      }
      onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, tagName !== "tag:yaml.org,2002:str");
      return schema[identity2.SCALAR];
    }
    function findScalarTagByTest({ atKey, directives, schema }, value, token, onError) {
      const tag = schema.tags.find((tag2) => (tag2.default === true || atKey && tag2.default === "key") && tag2.test?.test(value)) || schema[identity2.SCALAR];
      if (schema.compat) {
        const compat = schema.compat.find((tag2) => tag2.default && tag2.test?.test(value)) ?? schema[identity2.SCALAR];
        if (tag.tag !== compat.tag) {
          const ts = directives.tagString(tag.tag);
          const cs = directives.tagString(compat.tag);
          const msg = `Value may be parsed as either ${ts} or ${cs}`;
          onError(token, "TAG_RESOLVE_FAILED", msg, true);
        }
      }
      return tag;
    }
    exports.composeScalar = composeScalar;
  }
});

// node_modules/yaml/dist/compose/util-empty-scalar-position.js
var require_util_empty_scalar_position = __commonJS({
  "node_modules/yaml/dist/compose/util-empty-scalar-position.js"(exports) {
    "use strict";
    function emptyScalarPosition(offset, before, pos) {
      if (before) {
        pos ?? (pos = before.length);
        for (let i = pos - 1; i >= 0; --i) {
          let st = before[i];
          switch (st.type) {
            case "space":
            case "comment":
            case "newline":
              offset -= st.source.length;
              continue;
          }
          st = before[++i];
          while (st?.type === "space") {
            offset += st.source.length;
            st = before[++i];
          }
          break;
        }
      }
      return offset;
    }
    exports.emptyScalarPosition = emptyScalarPosition;
  }
});

// node_modules/yaml/dist/compose/compose-node.js
var require_compose_node = __commonJS({
  "node_modules/yaml/dist/compose/compose-node.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var identity2 = require_identity();
    var composeCollection = require_compose_collection();
    var composeScalar = require_compose_scalar();
    var resolveEnd = require_resolve_end();
    var utilEmptyScalarPosition = require_util_empty_scalar_position();
    var CN = { composeNode, composeEmptyNode };
    function composeNode(ctx, token, props, onError) {
      const atKey = ctx.atKey;
      const { spaceBefore, comment, anchor, tag } = props;
      let node;
      let isSrcToken = true;
      switch (token.type) {
        case "alias":
          node = composeAlias(ctx, token, onError);
          if (anchor || tag)
            onError(token, "ALIAS_PROPS", "An alias node must not specify any properties");
          break;
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "block-scalar":
          node = composeScalar.composeScalar(ctx, token, tag, onError);
          if (anchor)
            node.anchor = anchor.source.substring(1);
          break;
        case "block-map":
        case "block-seq":
        case "flow-collection":
          try {
            node = composeCollection.composeCollection(CN, ctx, token, props, onError);
            if (anchor)
              node.anchor = anchor.source.substring(1);
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            onError(token, "RESOURCE_EXHAUSTION", message);
          }
          break;
        default: {
          const message = token.type === "error" ? token.message : `Unsupported token (type: ${token.type})`;
          onError(token, "UNEXPECTED_TOKEN", message);
          isSrcToken = false;
        }
      }
      node ?? (node = composeEmptyNode(ctx, token.offset, void 0, null, props, onError));
      if (anchor && node.anchor === "")
        onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
      if (atKey && ctx.options.stringKeys && (!identity2.isScalar(node) || typeof node.value !== "string" || node.tag && node.tag !== "tag:yaml.org,2002:str")) {
        const msg = "With stringKeys, all keys must be strings";
        onError(tag ?? token, "NON_STRING_KEY", msg);
      }
      if (spaceBefore)
        node.spaceBefore = true;
      if (comment) {
        if (token.type === "scalar" && token.source === "")
          node.comment = comment;
        else
          node.commentBefore = comment;
      }
      if (ctx.options.keepSourceTokens && isSrcToken)
        node.srcToken = token;
      return node;
    }
    function composeEmptyNode(ctx, offset, before, pos, { spaceBefore, comment, anchor, tag, end }, onError) {
      const token = {
        type: "scalar",
        offset: utilEmptyScalarPosition.emptyScalarPosition(offset, before, pos),
        indent: -1,
        source: ""
      };
      const node = composeScalar.composeScalar(ctx, token, tag, onError);
      if (anchor) {
        node.anchor = anchor.source.substring(1);
        if (node.anchor === "")
          onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
      }
      if (spaceBefore)
        node.spaceBefore = true;
      if (comment) {
        node.comment = comment;
        node.range[2] = end;
      }
      return node;
    }
    function composeAlias({ options: options2 }, { offset, source: source2, end }, onError) {
      const alias = new Alias.Alias(source2.substring(1));
      if (alias.source === "")
        onError(offset, "BAD_ALIAS", "Alias cannot be an empty string");
      if (alias.source.endsWith(":"))
        onError(offset + source2.length - 1, "BAD_ALIAS", "Alias ending in : is ambiguous", true);
      const valueEnd = offset + source2.length;
      const re = resolveEnd.resolveEnd(end, valueEnd, options2.strict, onError);
      alias.range = [offset, valueEnd, re.offset];
      if (re.comment)
        alias.comment = re.comment;
      return alias;
    }
    exports.composeEmptyNode = composeEmptyNode;
    exports.composeNode = composeNode;
  }
});

// node_modules/yaml/dist/compose/compose-doc.js
var require_compose_doc = __commonJS({
  "node_modules/yaml/dist/compose/compose-doc.js"(exports) {
    "use strict";
    var Document = require_Document();
    var composeNode = require_compose_node();
    var resolveEnd = require_resolve_end();
    var resolveProps = require_resolve_props();
    function composeDoc(options2, directives, { offset, start, value, end }, onError) {
      const opts = Object.assign({ _directives: directives }, options2);
      const doc = new Document.Document(void 0, opts);
      const ctx = {
        atKey: false,
        atRoot: true,
        directives: doc.directives,
        options: doc.options,
        schema: doc.schema
      };
      const props = resolveProps.resolveProps(start, {
        indicator: "doc-start",
        next: value ?? end?.[0],
        offset,
        onError,
        parentIndent: 0,
        startOnNewline: true
      });
      if (props.found) {
        doc.directives.docStart = true;
        if (value && (value.type === "block-map" || value.type === "block-seq") && !props.hasNewline)
          onError(props.end, "MISSING_CHAR", "Block collection cannot start on same line with directives-end marker");
      }
      doc.contents = value ? composeNode.composeNode(ctx, value, props, onError) : composeNode.composeEmptyNode(ctx, props.end, start, null, props, onError);
      const contentEnd = doc.contents.range[2];
      const re = resolveEnd.resolveEnd(end, contentEnd, false, onError);
      if (re.comment)
        doc.comment = re.comment;
      doc.range = [offset, contentEnd, re.offset];
      return doc;
    }
    exports.composeDoc = composeDoc;
  }
});

// node_modules/yaml/dist/compose/composer.js
var require_composer = __commonJS({
  "node_modules/yaml/dist/compose/composer.js"(exports) {
    "use strict";
    var node_process = __require("process");
    var directives = require_directives();
    var Document = require_Document();
    var errors = require_errors();
    var identity2 = require_identity();
    var composeDoc = require_compose_doc();
    var resolveEnd = require_resolve_end();
    function getErrorPos(src) {
      if (typeof src === "number")
        return [src, src + 1];
      if (Array.isArray(src))
        return src.length === 2 ? src : [src[0], src[1]];
      const { offset, source: source2 } = src;
      return [offset, offset + (typeof source2 === "string" ? source2.length : 1)];
    }
    function parsePrelude(prelude) {
      let comment = "";
      let atComment = false;
      let afterEmptyLine = false;
      for (let i = 0; i < prelude.length; ++i) {
        const source2 = prelude[i];
        switch (source2[0]) {
          case "#":
            comment += (comment === "" ? "" : afterEmptyLine ? "\n\n" : "\n") + (source2.substring(1) || " ");
            atComment = true;
            afterEmptyLine = false;
            break;
          case "%":
            if (prelude[i + 1]?.[0] !== "#")
              i += 1;
            atComment = false;
            break;
          default:
            if (!atComment)
              afterEmptyLine = true;
            atComment = false;
        }
      }
      return { comment, afterEmptyLine };
    }
    var Composer = class {
      constructor(options2 = {}) {
        this.doc = null;
        this.atDirectives = false;
        this.prelude = [];
        this.errors = [];
        this.warnings = [];
        this.onError = (source2, code2, message, warning) => {
          const pos = getErrorPos(source2);
          if (warning)
            this.warnings.push(new errors.YAMLWarning(pos, code2, message));
          else
            this.errors.push(new errors.YAMLParseError(pos, code2, message));
        };
        this.directives = new directives.Directives({ version: options2.version || "1.2" });
        this.options = options2;
      }
      decorate(doc, afterDoc) {
        const { comment, afterEmptyLine } = parsePrelude(this.prelude);
        if (comment) {
          const dc = doc.contents;
          if (afterDoc) {
            doc.comment = doc.comment ? `${doc.comment}
${comment}` : comment;
          } else if (afterEmptyLine || doc.directives.docStart || !dc) {
            doc.commentBefore = comment;
          } else if (identity2.isCollection(dc) && !dc.flow && dc.items.length > 0) {
            let it = dc.items[0];
            if (identity2.isPair(it))
              it = it.key;
            const cb = it.commentBefore;
            it.commentBefore = cb ? `${comment}
${cb}` : comment;
          } else {
            const cb = dc.commentBefore;
            dc.commentBefore = cb ? `${comment}
${cb}` : comment;
          }
        }
        if (afterDoc) {
          for (let i = 0; i < this.errors.length; ++i)
            doc.errors.push(this.errors[i]);
          for (let i = 0; i < this.warnings.length; ++i)
            doc.warnings.push(this.warnings[i]);
        } else {
          doc.errors = this.errors;
          doc.warnings = this.warnings;
        }
        this.prelude = [];
        this.errors = [];
        this.warnings = [];
      }
      /**
       * Current stream status information.
       *
       * Mostly useful at the end of input for an empty stream.
       */
      streamInfo() {
        return {
          comment: parsePrelude(this.prelude).comment,
          directives: this.directives,
          errors: this.errors,
          warnings: this.warnings
        };
      }
      /**
       * Compose tokens into documents.
       *
       * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
       * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
       */
      *compose(tokens, forceDoc = false, endOffset = -1) {
        for (const token of tokens)
          yield* this.next(token);
        yield* this.end(forceDoc, endOffset);
      }
      /** Advance the composer by one CST token. */
      *next(token) {
        if (node_process.env.LOG_STREAM)
          console.dir(token, { depth: null });
        switch (token.type) {
          case "directive":
            this.directives.add(token.source, (offset, message, warning) => {
              const pos = getErrorPos(token);
              pos[0] += offset;
              this.onError(pos, "BAD_DIRECTIVE", message, warning);
            });
            this.prelude.push(token.source);
            this.atDirectives = true;
            break;
          case "document": {
            const doc = composeDoc.composeDoc(this.options, this.directives, token, this.onError);
            if (this.atDirectives && !doc.directives.docStart)
              this.onError(token, "MISSING_CHAR", "Missing directives-end/doc-start indicator line");
            this.decorate(doc, false);
            if (this.doc)
              yield this.doc;
            this.doc = doc;
            this.atDirectives = false;
            break;
          }
          case "byte-order-mark":
          case "space":
            break;
          case "comment":
          case "newline":
            this.prelude.push(token.source);
            break;
          case "error": {
            const msg = token.source ? `${token.message}: ${JSON.stringify(token.source)}` : token.message;
            const error = new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg);
            if (this.atDirectives || !this.doc)
              this.errors.push(error);
            else
              this.doc.errors.push(error);
            break;
          }
          case "doc-end": {
            if (!this.doc) {
              const msg = "Unexpected doc-end without preceding document";
              this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg));
              break;
            }
            this.doc.directives.docEnd = true;
            const end = resolveEnd.resolveEnd(token.end, token.offset + token.source.length, this.doc.options.strict, this.onError);
            this.decorate(this.doc, true);
            if (end.comment) {
              const dc = this.doc.comment;
              this.doc.comment = dc ? `${dc}
${end.comment}` : end.comment;
            }
            this.doc.range[2] = end.offset;
            break;
          }
          default:
            this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", `Unsupported token ${token.type}`));
        }
      }
      /**
       * Call at end of input to yield any remaining document.
       *
       * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
       * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
       */
      *end(forceDoc = false, endOffset = -1) {
        if (this.doc) {
          this.decorate(this.doc, true);
          yield this.doc;
          this.doc = null;
        } else if (forceDoc) {
          const opts = Object.assign({ _directives: this.directives }, this.options);
          const doc = new Document.Document(void 0, opts);
          if (this.atDirectives)
            this.onError(endOffset, "MISSING_CHAR", "Missing directives-end indicator line");
          doc.range = [0, endOffset, endOffset];
          this.decorate(doc, false);
          yield doc;
        }
      }
    };
    exports.Composer = Composer;
  }
});

// node_modules/yaml/dist/parse/cst-scalar.js
var require_cst_scalar = __commonJS({
  "node_modules/yaml/dist/parse/cst-scalar.js"(exports) {
    "use strict";
    var resolveBlockScalar = require_resolve_block_scalar();
    var resolveFlowScalar = require_resolve_flow_scalar();
    var errors = require_errors();
    var stringifyString = require_stringifyString();
    function resolveAsScalar(token, strict = true, onError) {
      if (token) {
        const _onError = (pos, code2, message) => {
          const offset = typeof pos === "number" ? pos : Array.isArray(pos) ? pos[0] : pos.offset;
          if (onError)
            onError(offset, code2, message);
          else
            throw new errors.YAMLParseError([offset, offset + 1], code2, message);
        };
        switch (token.type) {
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return resolveFlowScalar.resolveFlowScalar(token, strict, _onError);
          case "block-scalar":
            return resolveBlockScalar.resolveBlockScalar({ options: { strict } }, token, _onError);
        }
      }
      return null;
    }
    function createScalarToken(value, context2) {
      const { implicitKey = false, indent, inFlow = false, offset = -1, type = "PLAIN" } = context2;
      const source2 = stringifyString.stringifyString({ type, value }, {
        implicitKey,
        indent: indent > 0 ? " ".repeat(indent) : "",
        inFlow,
        options: { blockQuote: true, lineWidth: -1 }
      });
      const end = context2.end ?? [
        { type: "newline", offset: -1, indent, source: "\n" }
      ];
      switch (source2[0]) {
        case "|":
        case ">": {
          const he = source2.indexOf("\n");
          const head = source2.substring(0, he);
          const body2 = source2.substring(he + 1) + "\n";
          const props = [
            { type: "block-scalar-header", offset, indent, source: head }
          ];
          if (!addEndtoBlockProps(props, end))
            props.push({ type: "newline", offset: -1, indent, source: "\n" });
          return { type: "block-scalar", offset, indent, props, source: body2 };
        }
        case '"':
          return { type: "double-quoted-scalar", offset, indent, source: source2, end };
        case "'":
          return { type: "single-quoted-scalar", offset, indent, source: source2, end };
        default:
          return { type: "scalar", offset, indent, source: source2, end };
      }
    }
    function setScalarValue(token, value, context2 = {}) {
      let { afterKey = false, implicitKey = false, inFlow = false, type } = context2;
      let indent = "indent" in token ? token.indent : null;
      if (afterKey && typeof indent === "number")
        indent += 2;
      if (!type)
        switch (token.type) {
          case "single-quoted-scalar":
            type = "QUOTE_SINGLE";
            break;
          case "double-quoted-scalar":
            type = "QUOTE_DOUBLE";
            break;
          case "block-scalar": {
            const header = token.props[0];
            if (header.type !== "block-scalar-header")
              throw new Error("Invalid block scalar header");
            type = header.source[0] === ">" ? "BLOCK_FOLDED" : "BLOCK_LITERAL";
            break;
          }
          default:
            type = "PLAIN";
        }
      const source2 = stringifyString.stringifyString({ type, value }, {
        implicitKey: implicitKey || indent === null,
        indent: indent !== null && indent > 0 ? " ".repeat(indent) : "",
        inFlow,
        options: { blockQuote: true, lineWidth: -1 }
      });
      switch (source2[0]) {
        case "|":
        case ">":
          setBlockScalarValue(token, source2);
          break;
        case '"':
          setFlowScalarValue(token, source2, "double-quoted-scalar");
          break;
        case "'":
          setFlowScalarValue(token, source2, "single-quoted-scalar");
          break;
        default:
          setFlowScalarValue(token, source2, "scalar");
      }
    }
    function setBlockScalarValue(token, source2) {
      const he = source2.indexOf("\n");
      const head = source2.substring(0, he);
      const body2 = source2.substring(he + 1) + "\n";
      if (token.type === "block-scalar") {
        const header = token.props[0];
        if (header.type !== "block-scalar-header")
          throw new Error("Invalid block scalar header");
        header.source = head;
        token.source = body2;
      } else {
        const { offset } = token;
        const indent = "indent" in token ? token.indent : -1;
        const props = [
          { type: "block-scalar-header", offset, indent, source: head }
        ];
        if (!addEndtoBlockProps(props, "end" in token ? token.end : void 0))
          props.push({ type: "newline", offset: -1, indent, source: "\n" });
        for (const key of Object.keys(token))
          if (key !== "type" && key !== "offset")
            delete token[key];
        Object.assign(token, { type: "block-scalar", indent, props, source: body2 });
      }
    }
    function addEndtoBlockProps(props, end) {
      if (end)
        for (const st of end)
          switch (st.type) {
            case "space":
            case "comment":
              props.push(st);
              break;
            case "newline":
              props.push(st);
              return true;
          }
      return false;
    }
    function setFlowScalarValue(token, source2, type) {
      switch (token.type) {
        case "scalar":
        case "double-quoted-scalar":
        case "single-quoted-scalar":
          token.type = type;
          token.source = source2;
          break;
        case "block-scalar": {
          const end = token.props.slice(1);
          let oa = source2.length;
          if (token.props[0].type === "block-scalar-header")
            oa -= token.props[0].source.length;
          for (const tok of end)
            tok.offset += oa;
          delete token.props;
          Object.assign(token, { type, source: source2, end });
          break;
        }
        case "block-map":
        case "block-seq": {
          const offset = token.offset + source2.length;
          const nl = { type: "newline", offset, indent: token.indent, source: "\n" };
          delete token.items;
          Object.assign(token, { type, source: source2, end: [nl] });
          break;
        }
        default: {
          const indent = "indent" in token ? token.indent : -1;
          const end = "end" in token && Array.isArray(token.end) ? token.end.filter((st) => st.type === "space" || st.type === "comment" || st.type === "newline") : [];
          for (const key of Object.keys(token))
            if (key !== "type" && key !== "offset")
              delete token[key];
          Object.assign(token, { type, indent, source: source2, end });
        }
      }
    }
    exports.createScalarToken = createScalarToken;
    exports.resolveAsScalar = resolveAsScalar;
    exports.setScalarValue = setScalarValue;
  }
});

// node_modules/yaml/dist/parse/cst-stringify.js
var require_cst_stringify = __commonJS({
  "node_modules/yaml/dist/parse/cst-stringify.js"(exports) {
    "use strict";
    var stringify9 = (cst) => "type" in cst ? stringifyToken(cst) : stringifyItem(cst);
    function stringifyToken(token) {
      switch (token.type) {
        case "block-scalar": {
          let res = "";
          for (const tok of token.props)
            res += stringifyToken(tok);
          return res + token.source;
        }
        case "block-map":
        case "block-seq": {
          let res = "";
          for (const item of token.items)
            res += stringifyItem(item);
          return res;
        }
        case "flow-collection": {
          let res = token.start.source;
          for (const item of token.items)
            res += stringifyItem(item);
          for (const st of token.end)
            res += st.source;
          return res;
        }
        case "document": {
          let res = stringifyItem(token);
          if (token.end)
            for (const st of token.end)
              res += st.source;
          return res;
        }
        default: {
          let res = token.source;
          if ("end" in token && token.end)
            for (const st of token.end)
              res += st.source;
          return res;
        }
      }
    }
    function stringifyItem({ start, key, sep, value }) {
      let res = "";
      for (const st of start)
        res += st.source;
      if (key)
        res += stringifyToken(key);
      if (sep)
        for (const st of sep)
          res += st.source;
      if (value)
        res += stringifyToken(value);
      return res;
    }
    exports.stringify = stringify9;
  }
});

// node_modules/yaml/dist/parse/cst-visit.js
var require_cst_visit = __commonJS({
  "node_modules/yaml/dist/parse/cst-visit.js"(exports) {
    "use strict";
    var BREAK = /* @__PURE__ */ Symbol("break visit");
    var SKIP = /* @__PURE__ */ Symbol("skip children");
    var REMOVE = /* @__PURE__ */ Symbol("remove item");
    function visit(cst, visitor) {
      if ("type" in cst && cst.type === "document")
        cst = { start: cst.start, value: cst.value };
      _visit(Object.freeze([]), cst, visitor);
    }
    visit.BREAK = BREAK;
    visit.SKIP = SKIP;
    visit.REMOVE = REMOVE;
    visit.itemAtPath = (cst, path) => {
      let item = cst;
      for (const [field2, index] of path) {
        const tok = item?.[field2];
        if (tok && "items" in tok) {
          item = tok.items[index];
        } else
          return void 0;
      }
      return item;
    };
    visit.parentCollection = (cst, path) => {
      const parent = visit.itemAtPath(cst, path.slice(0, -1));
      const field2 = path[path.length - 1][0];
      const coll = parent?.[field2];
      if (coll && "items" in coll)
        return coll;
      throw new Error("Parent collection not found");
    };
    function _visit(path, item, visitor) {
      let ctrl = visitor(item, path);
      if (typeof ctrl === "symbol")
        return ctrl;
      for (const field2 of ["key", "value"]) {
        const token = item[field2];
        if (token && "items" in token) {
          for (let i = 0; i < token.items.length; ++i) {
            const ci = _visit(Object.freeze(path.concat([[field2, i]])), token.items[i], visitor);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              token.items.splice(i, 1);
              i -= 1;
            }
          }
          if (typeof ctrl === "function" && field2 === "key")
            ctrl = ctrl(item, path);
        }
      }
      return typeof ctrl === "function" ? ctrl(item, path) : ctrl;
    }
    exports.visit = visit;
  }
});

// node_modules/yaml/dist/parse/cst.js
var require_cst = __commonJS({
  "node_modules/yaml/dist/parse/cst.js"(exports) {
    "use strict";
    var cstScalar = require_cst_scalar();
    var cstStringify = require_cst_stringify();
    var cstVisit = require_cst_visit();
    var BOM = "\uFEFF";
    var DOCUMENT = "";
    var FLOW_END = "";
    var SCALAR = "";
    var isCollection = (token) => !!token && "items" in token;
    var isScalar = (token) => !!token && (token.type === "scalar" || token.type === "single-quoted-scalar" || token.type === "double-quoted-scalar" || token.type === "block-scalar");
    function prettyToken(token) {
      switch (token) {
        case BOM:
          return "<BOM>";
        case DOCUMENT:
          return "<DOC>";
        case FLOW_END:
          return "<FLOW_END>";
        case SCALAR:
          return "<SCALAR>";
        default:
          return JSON.stringify(token);
      }
    }
    function tokenType(source2) {
      switch (source2) {
        case BOM:
          return "byte-order-mark";
        case DOCUMENT:
          return "doc-mode";
        case FLOW_END:
          return "flow-error-end";
        case SCALAR:
          return "scalar";
        case "---":
          return "doc-start";
        case "...":
          return "doc-end";
        case "":
        case "\n":
        case "\r\n":
          return "newline";
        case "-":
          return "seq-item-ind";
        case "?":
          return "explicit-key-ind";
        case ":":
          return "map-value-ind";
        case "{":
          return "flow-map-start";
        case "}":
          return "flow-map-end";
        case "[":
          return "flow-seq-start";
        case "]":
          return "flow-seq-end";
        case ",":
          return "comma";
      }
      switch (source2[0]) {
        case " ":
        case "	":
          return "space";
        case "#":
          return "comment";
        case "%":
          return "directive-line";
        case "*":
          return "alias";
        case "&":
          return "anchor";
        case "!":
          return "tag";
        case "'":
          return "single-quoted-scalar";
        case '"':
          return "double-quoted-scalar";
        case "|":
        case ">":
          return "block-scalar-header";
      }
      return null;
    }
    exports.createScalarToken = cstScalar.createScalarToken;
    exports.resolveAsScalar = cstScalar.resolveAsScalar;
    exports.setScalarValue = cstScalar.setScalarValue;
    exports.stringify = cstStringify.stringify;
    exports.visit = cstVisit.visit;
    exports.BOM = BOM;
    exports.DOCUMENT = DOCUMENT;
    exports.FLOW_END = FLOW_END;
    exports.SCALAR = SCALAR;
    exports.isCollection = isCollection;
    exports.isScalar = isScalar;
    exports.prettyToken = prettyToken;
    exports.tokenType = tokenType;
  }
});

// node_modules/yaml/dist/parse/lexer.js
var require_lexer = __commonJS({
  "node_modules/yaml/dist/parse/lexer.js"(exports) {
    "use strict";
    var cst = require_cst();
    function isEmpty(ch) {
      switch (ch) {
        case void 0:
        case " ":
        case "\n":
        case "\r":
        case "	":
          return true;
        default:
          return false;
      }
    }
    var hexDigits = new Set("0123456789ABCDEFabcdef");
    var tagChars = new Set("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-#;/?:@&=+$_.!~*'()");
    var flowIndicatorChars = new Set(",[]{}");
    var invalidAnchorChars = new Set(" ,[]{}\n\r	");
    var isNotAnchorChar = (ch) => !ch || invalidAnchorChars.has(ch);
    var Lexer = class {
      constructor() {
        this.atEnd = false;
        this.blockScalarIndent = -1;
        this.blockScalarKeep = false;
        this.buffer = "";
        this.flowKey = false;
        this.flowLevel = 0;
        this.indentNext = 0;
        this.indentValue = 0;
        this.lineEndPos = null;
        this.next = null;
        this.pos = 0;
      }
      /**
       * Generate YAML tokens from the `source` string. If `incomplete`,
       * a part of the last line may be left as a buffer for the next call.
       *
       * @returns A generator of lexical tokens
       */
      *lex(source2, incomplete = false) {
        if (source2) {
          if (typeof source2 !== "string")
            throw TypeError("source is not a string");
          this.buffer = this.buffer ? this.buffer + source2 : source2;
          this.lineEndPos = null;
        }
        this.atEnd = !incomplete;
        let next = this.next ?? "stream";
        while (next && (incomplete || this.hasChars(1)))
          next = yield* this.parseNext(next);
      }
      atLineEnd() {
        let i = this.pos;
        let ch = this.buffer[i];
        while (ch === " " || ch === "	")
          ch = this.buffer[++i];
        if (!ch || ch === "#" || ch === "\n")
          return true;
        if (ch === "\r")
          return this.buffer[i + 1] === "\n";
        return false;
      }
      charAt(n3) {
        return this.buffer[this.pos + n3];
      }
      continueScalar(offset) {
        let ch = this.buffer[offset];
        if (this.indentNext > 0) {
          let indent = 0;
          while (ch === " ")
            ch = this.buffer[++indent + offset];
          if (ch === "\r") {
            const next = this.buffer[indent + offset + 1];
            if (next === "\n" || !next && !this.atEnd)
              return offset + indent + 1;
          }
          return ch === "\n" || indent >= this.indentNext || !ch && !this.atEnd ? offset + indent : -1;
        }
        if (ch === "-" || ch === ".") {
          const dt = this.buffer.substr(offset, 3);
          if ((dt === "---" || dt === "...") && isEmpty(this.buffer[offset + 3]))
            return -1;
        }
        return offset;
      }
      getLine() {
        let end = this.lineEndPos;
        if (typeof end !== "number" || end !== -1 && end < this.pos) {
          end = this.buffer.indexOf("\n", this.pos);
          this.lineEndPos = end;
        }
        if (end === -1)
          return this.atEnd ? this.buffer.substring(this.pos) : null;
        if (this.buffer[end - 1] === "\r")
          end -= 1;
        return this.buffer.substring(this.pos, end);
      }
      hasChars(n3) {
        return this.pos + n3 <= this.buffer.length;
      }
      setNext(state) {
        this.buffer = this.buffer.substring(this.pos);
        this.pos = 0;
        this.lineEndPos = null;
        this.next = state;
        return null;
      }
      peek(n3) {
        return this.buffer.substr(this.pos, n3);
      }
      *parseNext(next) {
        switch (next) {
          case "stream":
            return yield* this.parseStream();
          case "line-start":
            return yield* this.parseLineStart();
          case "block-start":
            return yield* this.parseBlockStart();
          case "doc":
            return yield* this.parseDocument();
          case "flow":
            return yield* this.parseFlowCollection();
          case "quoted-scalar":
            return yield* this.parseQuotedScalar();
          case "block-scalar":
            return yield* this.parseBlockScalar();
          case "plain-scalar":
            return yield* this.parsePlainScalar();
        }
      }
      *parseStream() {
        let line2 = this.getLine();
        if (line2 === null)
          return this.setNext("stream");
        if (line2[0] === cst.BOM) {
          yield* this.pushCount(1);
          line2 = line2.substring(1);
        }
        if (line2[0] === "%") {
          let dirEnd = line2.length;
          let cs = line2.indexOf("#");
          while (cs !== -1) {
            const ch = line2[cs - 1];
            if (ch === " " || ch === "	") {
              dirEnd = cs - 1;
              break;
            } else {
              cs = line2.indexOf("#", cs + 1);
            }
          }
          while (true) {
            const ch = line2[dirEnd - 1];
            if (ch === " " || ch === "	")
              dirEnd -= 1;
            else
              break;
          }
          const n3 = (yield* this.pushCount(dirEnd)) + (yield* this.pushSpaces(true));
          yield* this.pushCount(line2.length - n3);
          this.pushNewline();
          return "stream";
        }
        if (this.atLineEnd()) {
          const sp = yield* this.pushSpaces(true);
          yield* this.pushCount(line2.length - sp);
          yield* this.pushNewline();
          return "stream";
        }
        yield cst.DOCUMENT;
        return yield* this.parseLineStart();
      }
      *parseLineStart() {
        const ch = this.charAt(0);
        if (!ch && !this.atEnd)
          return this.setNext("line-start");
        if (ch === "-" || ch === ".") {
          if (!this.atEnd && !this.hasChars(4))
            return this.setNext("line-start");
          const s = this.peek(3);
          if ((s === "---" || s === "...") && isEmpty(this.charAt(3))) {
            yield* this.pushCount(3);
            this.indentValue = 0;
            this.indentNext = 0;
            return s === "---" ? "doc" : "stream";
          }
        }
        this.indentValue = yield* this.pushSpaces(false);
        if (this.indentNext > this.indentValue && !isEmpty(this.charAt(1)))
          this.indentNext = this.indentValue;
        return yield* this.parseBlockStart();
      }
      *parseBlockStart() {
        const [ch0, ch1] = this.peek(2);
        if (!ch1 && !this.atEnd)
          return this.setNext("block-start");
        if ((ch0 === "-" || ch0 === "?" || ch0 === ":") && isEmpty(ch1)) {
          const n3 = (yield* this.pushCount(1)) + (yield* this.pushSpaces(true));
          this.indentNext = this.indentValue + 1;
          this.indentValue += n3;
          return "block-start";
        }
        return "doc";
      }
      *parseDocument() {
        yield* this.pushSpaces(true);
        const line2 = this.getLine();
        if (line2 === null)
          return this.setNext("doc");
        let n3 = yield* this.pushIndicators();
        switch (line2[n3]) {
          case "#":
            yield* this.pushCount(line2.length - n3);
          // fallthrough
          case void 0:
            yield* this.pushNewline();
            return yield* this.parseLineStart();
          case "{":
          case "[":
            yield* this.pushCount(1);
            this.flowKey = false;
            this.flowLevel = 1;
            return "flow";
          case "}":
          case "]":
            yield* this.pushCount(1);
            return "doc";
          case "*":
            yield* this.pushUntil(isNotAnchorChar);
            return "doc";
          case '"':
          case "'":
            return yield* this.parseQuotedScalar();
          case "|":
          case ">":
            n3 += yield* this.parseBlockScalarHeader();
            n3 += yield* this.pushSpaces(true);
            yield* this.pushCount(line2.length - n3);
            yield* this.pushNewline();
            return yield* this.parseBlockScalar();
          default:
            return yield* this.parsePlainScalar();
        }
      }
      *parseFlowCollection() {
        let nl, sp;
        let indent = -1;
        do {
          nl = yield* this.pushNewline();
          if (nl > 0) {
            sp = yield* this.pushSpaces(false);
            this.indentValue = indent = sp;
          } else {
            sp = 0;
          }
          sp += yield* this.pushSpaces(true);
        } while (nl + sp > 0);
        const line2 = this.getLine();
        if (line2 === null)
          return this.setNext("flow");
        if (indent !== -1 && indent < this.indentNext && line2[0] !== "#" || indent === 0 && (line2.startsWith("---") || line2.startsWith("...")) && isEmpty(line2[3])) {
          const atFlowEndMarker = indent === this.indentNext - 1 && this.flowLevel === 1 && (line2[0] === "]" || line2[0] === "}");
          if (!atFlowEndMarker) {
            this.flowLevel = 0;
            yield cst.FLOW_END;
            return yield* this.parseLineStart();
          }
        }
        let n3 = 0;
        while (line2[n3] === ",") {
          n3 += yield* this.pushCount(1);
          n3 += yield* this.pushSpaces(true);
          this.flowKey = false;
        }
        n3 += yield* this.pushIndicators();
        switch (line2[n3]) {
          case void 0:
            return "flow";
          case "#":
            yield* this.pushCount(line2.length - n3);
            return "flow";
          case "{":
          case "[":
            yield* this.pushCount(1);
            this.flowKey = false;
            this.flowLevel += 1;
            return "flow";
          case "}":
          case "]":
            yield* this.pushCount(1);
            this.flowKey = true;
            this.flowLevel -= 1;
            return this.flowLevel ? "flow" : "doc";
          case "*":
            yield* this.pushUntil(isNotAnchorChar);
            return "flow";
          case '"':
          case "'":
            this.flowKey = true;
            return yield* this.parseQuotedScalar();
          case ":": {
            const next = this.charAt(1);
            if (this.flowKey || isEmpty(next) || next === ",") {
              this.flowKey = false;
              yield* this.pushCount(1);
              yield* this.pushSpaces(true);
              return "flow";
            }
          }
          // fallthrough
          default:
            this.flowKey = false;
            return yield* this.parsePlainScalar();
        }
      }
      *parseQuotedScalar() {
        const quote = this.charAt(0);
        let end = this.buffer.indexOf(quote, this.pos + 1);
        if (quote === "'") {
          while (end !== -1 && this.buffer[end + 1] === "'")
            end = this.buffer.indexOf("'", end + 2);
        } else {
          while (end !== -1) {
            let n3 = 0;
            while (this.buffer[end - 1 - n3] === "\\")
              n3 += 1;
            if (n3 % 2 === 0)
              break;
            end = this.buffer.indexOf('"', end + 1);
          }
        }
        const qb = this.buffer.substring(0, end);
        let nl = qb.indexOf("\n", this.pos);
        if (nl !== -1) {
          while (nl !== -1) {
            const cs = this.continueScalar(nl + 1);
            if (cs === -1)
              break;
            nl = qb.indexOf("\n", cs);
          }
          if (nl !== -1) {
            end = nl - (qb[nl - 1] === "\r" ? 2 : 1);
          }
        }
        if (end === -1) {
          if (!this.atEnd)
            return this.setNext("quoted-scalar");
          end = this.buffer.length;
        }
        yield* this.pushToIndex(end + 1, false);
        return this.flowLevel ? "flow" : "doc";
      }
      *parseBlockScalarHeader() {
        this.blockScalarIndent = -1;
        this.blockScalarKeep = false;
        let i = this.pos;
        while (true) {
          const ch = this.buffer[++i];
          if (ch === "+")
            this.blockScalarKeep = true;
          else if (ch > "0" && ch <= "9")
            this.blockScalarIndent = Number(ch) - 1;
          else if (ch !== "-")
            break;
        }
        return yield* this.pushUntil((ch) => isEmpty(ch) || ch === "#");
      }
      *parseBlockScalar() {
        let nl = this.pos - 1;
        let indent = 0;
        let ch;
        loop: for (let i2 = this.pos; ch = this.buffer[i2]; ++i2) {
          switch (ch) {
            case " ":
              indent += 1;
              break;
            case "\n":
              nl = i2;
              indent = 0;
              break;
            case "\r": {
              const next = this.buffer[i2 + 1];
              if (!next && !this.atEnd)
                return this.setNext("block-scalar");
              if (next === "\n")
                break;
            }
            // fallthrough
            default:
              break loop;
          }
        }
        if (!ch && !this.atEnd)
          return this.setNext("block-scalar");
        if (indent >= this.indentNext) {
          if (this.blockScalarIndent === -1)
            this.indentNext = indent;
          else {
            this.indentNext = this.blockScalarIndent + (this.indentNext === 0 ? 1 : this.indentNext);
          }
          do {
            const cs = this.continueScalar(nl + 1);
            if (cs === -1)
              break;
            nl = this.buffer.indexOf("\n", cs);
          } while (nl !== -1);
          if (nl === -1) {
            if (!this.atEnd)
              return this.setNext("block-scalar");
            nl = this.buffer.length;
          }
        }
        let i = nl + 1;
        ch = this.buffer[i];
        while (ch === " ")
          ch = this.buffer[++i];
        if (ch === "	") {
          while (ch === "	" || ch === " " || ch === "\r" || ch === "\n")
            ch = this.buffer[++i];
          nl = i - 1;
        } else if (!this.blockScalarKeep) {
          do {
            let i2 = nl - 1;
            let ch2 = this.buffer[i2];
            if (ch2 === "\r")
              ch2 = this.buffer[--i2];
            const lastChar = i2;
            while (ch2 === " ")
              ch2 = this.buffer[--i2];
            if (ch2 === "\n" && i2 >= this.pos && i2 + 1 + indent > lastChar)
              nl = i2;
            else
              break;
          } while (true);
        }
        yield cst.SCALAR;
        yield* this.pushToIndex(nl + 1, true);
        return yield* this.parseLineStart();
      }
      *parsePlainScalar() {
        const inFlow = this.flowLevel > 0;
        let end = this.pos - 1;
        let i = this.pos - 1;
        let ch;
        while (ch = this.buffer[++i]) {
          if (ch === ":") {
            const next = this.buffer[i + 1];
            if (isEmpty(next) || inFlow && flowIndicatorChars.has(next))
              break;
            end = i;
          } else if (isEmpty(ch)) {
            let next = this.buffer[i + 1];
            if (ch === "\r") {
              if (next === "\n") {
                i += 1;
                ch = "\n";
                next = this.buffer[i + 1];
              } else
                end = i;
            }
            if (next === "#" || inFlow && flowIndicatorChars.has(next))
              break;
            if (ch === "\n") {
              const cs = this.continueScalar(i + 1);
              if (cs === -1)
                break;
              i = Math.max(i, cs - 2);
            }
          } else {
            if (inFlow && flowIndicatorChars.has(ch))
              break;
            end = i;
          }
        }
        if (!ch && !this.atEnd)
          return this.setNext("plain-scalar");
        yield cst.SCALAR;
        yield* this.pushToIndex(end + 1, true);
        return inFlow ? "flow" : "doc";
      }
      *pushCount(n3) {
        if (n3 > 0) {
          yield this.buffer.substr(this.pos, n3);
          this.pos += n3;
          return n3;
        }
        return 0;
      }
      *pushToIndex(i, allowEmpty) {
        const s = this.buffer.slice(this.pos, i);
        if (s) {
          yield s;
          this.pos += s.length;
          return s.length;
        } else if (allowEmpty)
          yield "";
        return 0;
      }
      *pushIndicators() {
        let n3 = 0;
        loop: while (true) {
          switch (this.charAt(0)) {
            case "!":
              n3 += yield* this.pushTag();
              n3 += yield* this.pushSpaces(true);
              continue loop;
            case "&":
              n3 += yield* this.pushUntil(isNotAnchorChar);
              n3 += yield* this.pushSpaces(true);
              continue loop;
            case "-":
            // this is an error
            case "?":
            // this is an error outside flow collections
            case ":": {
              const inFlow = this.flowLevel > 0;
              const ch1 = this.charAt(1);
              if (isEmpty(ch1) || inFlow && flowIndicatorChars.has(ch1)) {
                if (!inFlow)
                  this.indentNext = this.indentValue + 1;
                else if (this.flowKey)
                  this.flowKey = false;
                n3 += yield* this.pushCount(1);
                n3 += yield* this.pushSpaces(true);
                continue loop;
              }
            }
          }
          break loop;
        }
        return n3;
      }
      *pushTag() {
        if (this.charAt(1) === "<") {
          let i = this.pos + 2;
          let ch = this.buffer[i];
          while (!isEmpty(ch) && ch !== ">")
            ch = this.buffer[++i];
          return yield* this.pushToIndex(ch === ">" ? i + 1 : i, false);
        } else {
          let i = this.pos + 1;
          let ch = this.buffer[i];
          while (ch) {
            if (tagChars.has(ch))
              ch = this.buffer[++i];
            else if (ch === "%" && hexDigits.has(this.buffer[i + 1]) && hexDigits.has(this.buffer[i + 2])) {
              ch = this.buffer[i += 3];
            } else
              break;
          }
          return yield* this.pushToIndex(i, false);
        }
      }
      *pushNewline() {
        const ch = this.buffer[this.pos];
        if (ch === "\n")
          return yield* this.pushCount(1);
        else if (ch === "\r" && this.charAt(1) === "\n")
          return yield* this.pushCount(2);
        else
          return 0;
      }
      *pushSpaces(allowTabs) {
        let i = this.pos - 1;
        let ch;
        do {
          ch = this.buffer[++i];
        } while (ch === " " || allowTabs && ch === "	");
        const n3 = i - this.pos;
        if (n3 > 0) {
          yield this.buffer.substr(this.pos, n3);
          this.pos = i;
        }
        return n3;
      }
      *pushUntil(test) {
        let i = this.pos;
        let ch = this.buffer[i];
        while (!test(ch))
          ch = this.buffer[++i];
        return yield* this.pushToIndex(i, false);
      }
    };
    exports.Lexer = Lexer;
  }
});

// node_modules/yaml/dist/parse/line-counter.js
var require_line_counter = __commonJS({
  "node_modules/yaml/dist/parse/line-counter.js"(exports) {
    "use strict";
    var LineCounter = class {
      constructor() {
        this.lineStarts = [];
        this.addNewLine = (offset) => this.lineStarts.push(offset);
        this.linePos = (offset) => {
          let low = 0;
          let high = this.lineStarts.length;
          while (low < high) {
            const mid = low + high >> 1;
            if (this.lineStarts[mid] < offset)
              low = mid + 1;
            else
              high = mid;
          }
          if (this.lineStarts[low] === offset)
            return { line: low + 1, col: 1 };
          if (low === 0)
            return { line: 0, col: offset };
          const start = this.lineStarts[low - 1];
          return { line: low, col: offset - start + 1 };
        };
      }
    };
    exports.LineCounter = LineCounter;
  }
});

// node_modules/yaml/dist/parse/parser.js
var require_parser = __commonJS({
  "node_modules/yaml/dist/parse/parser.js"(exports) {
    "use strict";
    var node_process = __require("process");
    var cst = require_cst();
    var lexer = require_lexer();
    function includesToken(list3, type) {
      for (let i = 0; i < list3.length; ++i)
        if (list3[i].type === type)
          return true;
      return false;
    }
    function findNonEmptyIndex(list3) {
      for (let i = 0; i < list3.length; ++i) {
        switch (list3[i].type) {
          case "space":
          case "comment":
          case "newline":
            break;
          default:
            return i;
        }
      }
      return -1;
    }
    function isFlowToken(token) {
      switch (token?.type) {
        case "alias":
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "flow-collection":
          return true;
        default:
          return false;
      }
    }
    function getPrevProps(parent) {
      switch (parent.type) {
        case "document":
          return parent.start;
        case "block-map": {
          const it = parent.items[parent.items.length - 1];
          return it.sep ?? it.start;
        }
        case "block-seq":
          return parent.items[parent.items.length - 1].start;
        /* istanbul ignore next should not happen */
        default:
          return [];
      }
    }
    function getFirstKeyStartProps(prev) {
      if (prev.length === 0)
        return [];
      let i = prev.length;
      loop: while (--i >= 0) {
        switch (prev[i].type) {
          case "doc-start":
          case "explicit-key-ind":
          case "map-value-ind":
          case "seq-item-ind":
          case "newline":
            break loop;
        }
      }
      while (prev[++i]?.type === "space") {
      }
      return prev.splice(i, prev.length);
    }
    function arrayPushArray(target2, source2) {
      if (source2.length < 1e5)
        Array.prototype.push.apply(target2, source2);
      else
        for (let i = 0; i < source2.length; ++i)
          target2.push(source2[i]);
    }
    function fixFlowSeqItems(fc) {
      if (fc.start.type === "flow-seq-start") {
        for (const it of fc.items) {
          if (it.sep && !it.value && !includesToken(it.start, "explicit-key-ind") && !includesToken(it.sep, "map-value-ind")) {
            if (it.key)
              it.value = it.key;
            delete it.key;
            if (isFlowToken(it.value)) {
              if (it.value.end)
                arrayPushArray(it.value.end, it.sep);
              else
                it.value.end = it.sep;
            } else
              arrayPushArray(it.start, it.sep);
            delete it.sep;
          }
        }
      }
    }
    var Parser = class {
      /**
       * @param onNewLine - If defined, called separately with the start position of
       *   each new line (in `parse()`, including the start of input).
       */
      constructor(onNewLine) {
        this.atNewLine = true;
        this.atScalar = false;
        this.indent = 0;
        this.offset = 0;
        this.onKeyLine = false;
        this.stack = [];
        this.source = "";
        this.type = "";
        this.lexer = new lexer.Lexer();
        this.onNewLine = onNewLine;
      }
      /**
       * Parse `source` as a YAML stream.
       * If `incomplete`, a part of the last line may be left as a buffer for the next call.
       *
       * Errors are not thrown, but yielded as `{ type: 'error', message }` tokens.
       *
       * @returns A generator of tokens representing each directive, document, and other structure.
       */
      *parse(source2, incomplete = false) {
        if (this.onNewLine && this.offset === 0)
          this.onNewLine(0);
        for (const lexeme of this.lexer.lex(source2, incomplete))
          yield* this.next(lexeme);
        if (!incomplete)
          yield* this.end();
      }
      /**
       * Advance the parser by the `source` of one lexical token.
       */
      *next(source2) {
        this.source = source2;
        if (node_process.env.LOG_TOKENS)
          console.log("|", cst.prettyToken(source2));
        if (this.atScalar) {
          this.atScalar = false;
          yield* this.step();
          this.offset += source2.length;
          return;
        }
        const type = cst.tokenType(source2);
        if (!type) {
          const message = `Not a YAML token: ${source2}`;
          yield* this.pop({ type: "error", offset: this.offset, message, source: source2 });
          this.offset += source2.length;
        } else if (type === "scalar") {
          this.atNewLine = false;
          this.atScalar = true;
          this.type = "scalar";
        } else {
          this.type = type;
          yield* this.step();
          switch (type) {
            case "newline":
              this.atNewLine = true;
              this.indent = 0;
              if (this.onNewLine)
                this.onNewLine(this.offset + source2.length);
              break;
            case "space":
              if (this.atNewLine && source2[0] === " ")
                this.indent += source2.length;
              break;
            case "explicit-key-ind":
            case "map-value-ind":
            case "seq-item-ind":
              if (this.atNewLine)
                this.indent += source2.length;
              break;
            case "doc-mode":
            case "flow-error-end":
              return;
            default:
              this.atNewLine = false;
          }
          this.offset += source2.length;
        }
      }
      /** Call at end of input to push out any remaining constructions */
      *end() {
        while (this.stack.length > 0)
          yield* this.pop();
      }
      get sourceToken() {
        const st = {
          type: this.type,
          offset: this.offset,
          indent: this.indent,
          source: this.source
        };
        return st;
      }
      *step() {
        const top2 = this.peek(1);
        if (this.type === "doc-end" && top2?.type !== "doc-end") {
          while (this.stack.length > 0)
            yield* this.pop();
          this.stack.push({
            type: "doc-end",
            offset: this.offset,
            source: this.source
          });
          return;
        }
        if (!top2)
          return yield* this.stream();
        switch (top2.type) {
          case "document":
            return yield* this.document(top2);
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return yield* this.scalar(top2);
          case "block-scalar":
            return yield* this.blockScalar(top2);
          case "block-map":
            return yield* this.blockMap(top2);
          case "block-seq":
            return yield* this.blockSequence(top2);
          case "flow-collection":
            return yield* this.flowCollection(top2);
          case "doc-end":
            return yield* this.documentEnd(top2);
        }
        yield* this.pop();
      }
      peek(n3) {
        return this.stack[this.stack.length - n3];
      }
      *pop(error) {
        const token = error ?? this.stack.pop();
        if (!token) {
          const message = "Tried to pop an empty stack";
          yield { type: "error", offset: this.offset, source: "", message };
        } else if (this.stack.length === 0) {
          yield token;
        } else {
          const top2 = this.peek(1);
          if (token.type === "block-scalar") {
            token.indent = "indent" in top2 ? top2.indent : 0;
          } else if (token.type === "flow-collection" && top2.type === "document") {
            token.indent = 0;
          }
          if (token.type === "flow-collection")
            fixFlowSeqItems(token);
          switch (top2.type) {
            case "document":
              top2.value = token;
              break;
            case "block-scalar":
              top2.props.push(token);
              break;
            case "block-map": {
              const it = top2.items[top2.items.length - 1];
              if (it.value) {
                top2.items.push({ start: [], key: token, sep: [] });
                this.onKeyLine = true;
                return;
              } else if (it.sep) {
                it.value = token;
              } else {
                Object.assign(it, { key: token, sep: [] });
                this.onKeyLine = !it.explicitKey;
                return;
              }
              break;
            }
            case "block-seq": {
              const it = top2.items[top2.items.length - 1];
              if (it.value)
                top2.items.push({ start: [], value: token });
              else
                it.value = token;
              break;
            }
            case "flow-collection": {
              const it = top2.items[top2.items.length - 1];
              if (!it || it.value)
                top2.items.push({ start: [], key: token, sep: [] });
              else if (it.sep)
                it.value = token;
              else
                Object.assign(it, { key: token, sep: [] });
              return;
            }
            /* istanbul ignore next should not happen */
            default:
              yield* this.pop();
              yield* this.pop(token);
          }
          if ((top2.type === "document" || top2.type === "block-map" || top2.type === "block-seq") && (token.type === "block-map" || token.type === "block-seq")) {
            const last = token.items[token.items.length - 1];
            if (last && !last.sep && !last.value && last.start.length > 0 && findNonEmptyIndex(last.start) === -1 && (token.indent === 0 || last.start.every((st) => st.type !== "comment" || st.indent < token.indent))) {
              if (top2.type === "document")
                top2.end = last.start;
              else
                top2.items.push({ start: last.start });
              token.items.splice(-1, 1);
            }
          }
        }
      }
      *stream() {
        switch (this.type) {
          case "directive-line":
            yield { type: "directive", offset: this.offset, source: this.source };
            return;
          case "byte-order-mark":
          case "space":
          case "comment":
          case "newline":
            yield this.sourceToken;
            return;
          case "doc-mode":
          case "doc-start": {
            const doc = {
              type: "document",
              offset: this.offset,
              start: []
            };
            if (this.type === "doc-start")
              doc.start.push(this.sourceToken);
            this.stack.push(doc);
            return;
          }
        }
        yield {
          type: "error",
          offset: this.offset,
          message: `Unexpected ${this.type} token in YAML stream`,
          source: this.source
        };
      }
      *document(doc) {
        if (doc.value)
          return yield* this.lineEnd(doc);
        switch (this.type) {
          case "doc-start": {
            if (findNonEmptyIndex(doc.start) !== -1) {
              yield* this.pop();
              yield* this.step();
            } else
              doc.start.push(this.sourceToken);
            return;
          }
          case "anchor":
          case "tag":
          case "space":
          case "comment":
          case "newline":
            doc.start.push(this.sourceToken);
            return;
        }
        const bv = this.startBlockValue(doc);
        if (bv)
          this.stack.push(bv);
        else {
          yield {
            type: "error",
            offset: this.offset,
            message: `Unexpected ${this.type} token in YAML document`,
            source: this.source
          };
        }
      }
      *scalar(scalar) {
        if (this.type === "map-value-ind") {
          const prev = getPrevProps(this.peek(2));
          const start = getFirstKeyStartProps(prev);
          let sep;
          if (scalar.end) {
            sep = scalar.end;
            sep.push(this.sourceToken);
            delete scalar.end;
          } else
            sep = [this.sourceToken];
          const map = {
            type: "block-map",
            offset: scalar.offset,
            indent: scalar.indent,
            items: [{ start, key: scalar, sep }]
          };
          this.onKeyLine = true;
          this.stack[this.stack.length - 1] = map;
        } else
          yield* this.lineEnd(scalar);
      }
      *blockScalar(scalar) {
        switch (this.type) {
          case "space":
          case "comment":
          case "newline":
            scalar.props.push(this.sourceToken);
            return;
          case "scalar":
            scalar.source = this.source;
            this.atNewLine = true;
            this.indent = 0;
            if (this.onNewLine) {
              let nl = this.source.indexOf("\n") + 1;
              while (nl !== 0) {
                this.onNewLine(this.offset + nl);
                nl = this.source.indexOf("\n", nl) + 1;
              }
            }
            yield* this.pop();
            break;
          /* istanbul ignore next should not happen */
          default:
            yield* this.pop();
            yield* this.step();
        }
      }
      *blockMap(map) {
        const it = map.items[map.items.length - 1];
        switch (this.type) {
          case "newline":
            this.onKeyLine = false;
            if (it.value) {
              const end = "end" in it.value ? it.value.end : void 0;
              const last = Array.isArray(end) ? end[end.length - 1] : void 0;
              if (last?.type === "comment")
                end?.push(this.sourceToken);
              else
                map.items.push({ start: [this.sourceToken] });
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              it.start.push(this.sourceToken);
            }
            return;
          case "space":
          case "comment":
            if (it.value) {
              map.items.push({ start: [this.sourceToken] });
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              if (this.atIndentedComment(it.start, map.indent)) {
                const prev = map.items[map.items.length - 2];
                const end = prev?.value?.end;
                if (Array.isArray(end)) {
                  arrayPushArray(end, it.start);
                  end.push(this.sourceToken);
                  map.items.pop();
                  return;
                }
              }
              it.start.push(this.sourceToken);
            }
            return;
        }
        if (this.indent >= map.indent) {
          const atMapIndent = !this.onKeyLine && this.indent === map.indent;
          const atNextItem = atMapIndent && (it.sep || it.explicitKey) && this.type !== "seq-item-ind";
          let start = [];
          if (atNextItem && it.sep && !it.value) {
            const nl = [];
            for (let i = 0; i < it.sep.length; ++i) {
              const st = it.sep[i];
              switch (st.type) {
                case "newline":
                  nl.push(i);
                  break;
                case "space":
                  break;
                case "comment":
                  if (st.indent > map.indent)
                    nl.length = 0;
                  break;
                default:
                  nl.length = 0;
              }
            }
            if (nl.length >= 2)
              start = it.sep.splice(nl[1]);
          }
          switch (this.type) {
            case "anchor":
            case "tag":
              if (atNextItem || it.value) {
                start.push(this.sourceToken);
                map.items.push({ start });
                this.onKeyLine = true;
              } else if (it.sep) {
                it.sep.push(this.sourceToken);
              } else {
                it.start.push(this.sourceToken);
              }
              return;
            case "explicit-key-ind":
              if (!it.sep && !it.explicitKey) {
                it.start.push(this.sourceToken);
                it.explicitKey = true;
              } else if (atNextItem || it.value) {
                start.push(this.sourceToken);
                map.items.push({ start, explicitKey: true });
              } else {
                this.stack.push({
                  type: "block-map",
                  offset: this.offset,
                  indent: this.indent,
                  items: [{ start: [this.sourceToken], explicitKey: true }]
                });
              }
              this.onKeyLine = true;
              return;
            case "map-value-ind":
              if (it.explicitKey) {
                if (!it.sep) {
                  if (includesToken(it.start, "newline")) {
                    Object.assign(it, { key: null, sep: [this.sourceToken] });
                  } else {
                    const start2 = getFirstKeyStartProps(it.start);
                    this.stack.push({
                      type: "block-map",
                      offset: this.offset,
                      indent: this.indent,
                      items: [{ start: start2, key: null, sep: [this.sourceToken] }]
                    });
                  }
                } else if (it.value) {
                  map.items.push({ start: [], key: null, sep: [this.sourceToken] });
                } else if (includesToken(it.sep, "map-value-ind")) {
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start, key: null, sep: [this.sourceToken] }]
                  });
                } else if (isFlowToken(it.key) && !includesToken(it.sep, "newline")) {
                  const start2 = getFirstKeyStartProps(it.start);
                  const key = it.key;
                  const sep = it.sep;
                  sep.push(this.sourceToken);
                  delete it.key;
                  delete it.sep;
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: start2, key, sep }]
                  });
                } else if (start.length > 0) {
                  it.sep = it.sep.concat(start, this.sourceToken);
                } else {
                  it.sep.push(this.sourceToken);
                }
              } else {
                if (!it.sep) {
                  Object.assign(it, { key: null, sep: [this.sourceToken] });
                } else if (it.value || atNextItem) {
                  map.items.push({ start, key: null, sep: [this.sourceToken] });
                } else if (includesToken(it.sep, "map-value-ind")) {
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: [], key: null, sep: [this.sourceToken] }]
                  });
                } else {
                  it.sep.push(this.sourceToken);
                }
              }
              this.onKeyLine = true;
              return;
            case "alias":
            case "scalar":
            case "single-quoted-scalar":
            case "double-quoted-scalar": {
              const fs = this.flowScalar(this.type);
              if (atNextItem || it.value) {
                map.items.push({ start, key: fs, sep: [] });
                this.onKeyLine = true;
              } else if (it.sep) {
                this.stack.push(fs);
              } else {
                Object.assign(it, { key: fs, sep: [] });
                this.onKeyLine = true;
              }
              return;
            }
            default: {
              const bv = this.startBlockValue(map);
              if (bv) {
                if (bv.type === "block-seq") {
                  if (!it.explicitKey && it.sep && !includesToken(it.sep, "newline")) {
                    yield* this.pop({
                      type: "error",
                      offset: this.offset,
                      message: "Unexpected block-seq-ind on same line with key",
                      source: this.source
                    });
                    return;
                  }
                } else if (atMapIndent) {
                  map.items.push({ start });
                }
                this.stack.push(bv);
                return;
              }
            }
          }
        }
        yield* this.pop();
        yield* this.step();
      }
      *blockSequence(seq) {
        const it = seq.items[seq.items.length - 1];
        switch (this.type) {
          case "newline":
            if (it.value) {
              const end = "end" in it.value ? it.value.end : void 0;
              const last = Array.isArray(end) ? end[end.length - 1] : void 0;
              if (last?.type === "comment")
                end?.push(this.sourceToken);
              else
                seq.items.push({ start: [this.sourceToken] });
            } else
              it.start.push(this.sourceToken);
            return;
          case "space":
          case "comment":
            if (it.value)
              seq.items.push({ start: [this.sourceToken] });
            else {
              if (this.atIndentedComment(it.start, seq.indent)) {
                const prev = seq.items[seq.items.length - 2];
                const end = prev?.value?.end;
                if (Array.isArray(end)) {
                  arrayPushArray(end, it.start);
                  end.push(this.sourceToken);
                  seq.items.pop();
                  return;
                }
              }
              it.start.push(this.sourceToken);
            }
            return;
          case "anchor":
          case "tag":
            if (it.value || this.indent <= seq.indent)
              break;
            it.start.push(this.sourceToken);
            return;
          case "seq-item-ind":
            if (this.indent !== seq.indent)
              break;
            if (it.value || includesToken(it.start, "seq-item-ind"))
              seq.items.push({ start: [this.sourceToken] });
            else
              it.start.push(this.sourceToken);
            return;
        }
        if (this.indent > seq.indent) {
          const bv = this.startBlockValue(seq);
          if (bv) {
            this.stack.push(bv);
            return;
          }
        }
        yield* this.pop();
        yield* this.step();
      }
      *flowCollection(fc) {
        const it = fc.items[fc.items.length - 1];
        if (this.type === "flow-error-end") {
          let top2;
          do {
            yield* this.pop();
            top2 = this.peek(1);
          } while (top2?.type === "flow-collection");
        } else if (fc.end.length === 0) {
          switch (this.type) {
            case "comma":
            case "explicit-key-ind":
              if (!it || it.sep)
                fc.items.push({ start: [this.sourceToken] });
              else
                it.start.push(this.sourceToken);
              return;
            case "map-value-ind":
              if (!it || it.value)
                fc.items.push({ start: [], key: null, sep: [this.sourceToken] });
              else if (it.sep)
                it.sep.push(this.sourceToken);
              else
                Object.assign(it, { key: null, sep: [this.sourceToken] });
              return;
            case "space":
            case "comment":
            case "newline":
            case "anchor":
            case "tag":
              if (!it || it.value)
                fc.items.push({ start: [this.sourceToken] });
              else if (it.sep)
                it.sep.push(this.sourceToken);
              else
                it.start.push(this.sourceToken);
              return;
            case "alias":
            case "scalar":
            case "single-quoted-scalar":
            case "double-quoted-scalar": {
              const fs = this.flowScalar(this.type);
              if (!it || it.value)
                fc.items.push({ start: [], key: fs, sep: [] });
              else if (it.sep)
                this.stack.push(fs);
              else
                Object.assign(it, { key: fs, sep: [] });
              return;
            }
            case "flow-map-end":
            case "flow-seq-end":
              fc.end.push(this.sourceToken);
              return;
          }
          const bv = this.startBlockValue(fc);
          if (bv)
            this.stack.push(bv);
          else {
            yield* this.pop();
            yield* this.step();
          }
        } else {
          const parent = this.peek(2);
          if (parent.type === "block-map" && (this.type === "map-value-ind" && parent.indent === fc.indent || this.type === "newline" && !parent.items[parent.items.length - 1].sep)) {
            yield* this.pop();
            yield* this.step();
          } else if (this.type === "map-value-ind" && parent.type !== "flow-collection") {
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            fixFlowSeqItems(fc);
            const sep = fc.end.splice(1, fc.end.length);
            sep.push(this.sourceToken);
            const map = {
              type: "block-map",
              offset: fc.offset,
              indent: fc.indent,
              items: [{ start, key: fc, sep }]
            };
            this.onKeyLine = true;
            this.stack[this.stack.length - 1] = map;
          } else {
            yield* this.lineEnd(fc);
          }
        }
      }
      flowScalar(type) {
        if (this.onNewLine) {
          let nl = this.source.indexOf("\n") + 1;
          while (nl !== 0) {
            this.onNewLine(this.offset + nl);
            nl = this.source.indexOf("\n", nl) + 1;
          }
        }
        return {
          type,
          offset: this.offset,
          indent: this.indent,
          source: this.source
        };
      }
      startBlockValue(parent) {
        switch (this.type) {
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return this.flowScalar(this.type);
          case "block-scalar-header":
            return {
              type: "block-scalar",
              offset: this.offset,
              indent: this.indent,
              props: [this.sourceToken],
              source: ""
            };
          case "flow-map-start":
          case "flow-seq-start":
            return {
              type: "flow-collection",
              offset: this.offset,
              indent: this.indent,
              start: this.sourceToken,
              items: [],
              end: []
            };
          case "seq-item-ind":
            return {
              type: "block-seq",
              offset: this.offset,
              indent: this.indent,
              items: [{ start: [this.sourceToken] }]
            };
          case "explicit-key-ind": {
            this.onKeyLine = true;
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            start.push(this.sourceToken);
            return {
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start, explicitKey: true }]
            };
          }
          case "map-value-ind": {
            this.onKeyLine = true;
            const prev = getPrevProps(parent);
            const start = getFirstKeyStartProps(prev);
            return {
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start, key: null, sep: [this.sourceToken] }]
            };
          }
        }
        return null;
      }
      atIndentedComment(start, indent) {
        if (this.type !== "comment")
          return false;
        if (this.indent <= indent)
          return false;
        return start.every((st) => st.type === "newline" || st.type === "space");
      }
      *documentEnd(docEnd) {
        if (this.type !== "doc-mode") {
          if (docEnd.end)
            docEnd.end.push(this.sourceToken);
          else
            docEnd.end = [this.sourceToken];
          if (this.type === "newline")
            yield* this.pop();
        }
      }
      *lineEnd(token) {
        switch (this.type) {
          case "comma":
          case "doc-start":
          case "doc-end":
          case "flow-seq-end":
          case "flow-map-end":
          case "map-value-ind":
            yield* this.pop();
            yield* this.step();
            break;
          case "newline":
            this.onKeyLine = false;
          // fallthrough
          case "space":
          case "comment":
          default:
            if (token.end)
              token.end.push(this.sourceToken);
            else
              token.end = [this.sourceToken];
            if (this.type === "newline")
              yield* this.pop();
        }
      }
    };
    exports.Parser = Parser;
  }
});

// node_modules/yaml/dist/public-api.js
var require_public_api = __commonJS({
  "node_modules/yaml/dist/public-api.js"(exports) {
    "use strict";
    var composer = require_composer();
    var Document = require_Document();
    var errors = require_errors();
    var log2 = require_log();
    var identity2 = require_identity();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    function parseOptions(options2) {
      const prettyErrors = options2.prettyErrors !== false;
      const lineCounter$1 = options2.lineCounter || prettyErrors && new lineCounter.LineCounter() || null;
      return { lineCounter: lineCounter$1, prettyErrors };
    }
    function parseAllDocuments(source2, options2 = {}) {
      const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options2);
      const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
      const composer$1 = new composer.Composer(options2);
      const docs = Array.from(composer$1.compose(parser$1.parse(source2)));
      if (prettyErrors && lineCounter2)
        for (const doc of docs) {
          doc.errors.forEach(errors.prettifyError(source2, lineCounter2));
          doc.warnings.forEach(errors.prettifyError(source2, lineCounter2));
        }
      if (docs.length > 0)
        return docs;
      return Object.assign([], { empty: true }, composer$1.streamInfo());
    }
    function parseDocument(source2, options2 = {}) {
      const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options2);
      const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
      const composer$1 = new composer.Composer(options2);
      let doc = null;
      for (const _doc of composer$1.compose(parser$1.parse(source2), true, source2.length)) {
        if (!doc)
          doc = _doc;
        else if (doc.options.logLevel !== "silent") {
          doc.errors.push(new errors.YAMLParseError(_doc.range.slice(0, 2), "MULTIPLE_DOCS", "Source contains multiple documents; please use YAML.parseAllDocuments()"));
          break;
        }
      }
      if (prettyErrors && lineCounter2) {
        doc.errors.forEach(errors.prettifyError(source2, lineCounter2));
        doc.warnings.forEach(errors.prettifyError(source2, lineCounter2));
      }
      return doc;
    }
    function parse6(src, reviver, options2) {
      let _reviver = void 0;
      if (typeof reviver === "function") {
        _reviver = reviver;
      } else if (options2 === void 0 && reviver && typeof reviver === "object") {
        options2 = reviver;
      }
      const doc = parseDocument(src, options2);
      if (!doc)
        return null;
      doc.warnings.forEach((warning) => log2.warn(doc.options.logLevel, warning));
      if (doc.errors.length > 0) {
        if (doc.options.logLevel !== "silent")
          throw doc.errors[0];
        else
          doc.errors = [];
      }
      return doc.toJS(Object.assign({ reviver: _reviver }, options2));
    }
    function stringify9(value, replacer, options2) {
      let _replacer = null;
      if (typeof replacer === "function" || Array.isArray(replacer)) {
        _replacer = replacer;
      } else if (options2 === void 0 && replacer) {
        options2 = replacer;
      }
      if (typeof options2 === "string")
        options2 = options2.length;
      if (typeof options2 === "number") {
        const indent = Math.round(options2);
        options2 = indent < 1 ? void 0 : indent > 8 ? { indent: 8 } : { indent };
      }
      if (value === void 0) {
        const { keepUndefined } = options2 ?? replacer ?? {};
        if (!keepUndefined)
          return void 0;
      }
      if (identity2.isDocument(value) && !_replacer)
        return value.toString(options2);
      return new Document.Document(value, _replacer, options2).toString(options2);
    }
    exports.parse = parse6;
    exports.parseAllDocuments = parseAllDocuments;
    exports.parseDocument = parseDocument;
    exports.stringify = stringify9;
  }
});

// node_modules/yaml/dist/index.js
var require_dist = __commonJS({
  "node_modules/yaml/dist/index.js"(exports) {
    "use strict";
    var composer = require_composer();
    var Document = require_Document();
    var Schema = require_Schema();
    var errors = require_errors();
    var Alias = require_Alias();
    var identity2 = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var cst = require_cst();
    var lexer = require_lexer();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    var publicApi = require_public_api();
    var visit = require_visit();
    exports.Composer = composer.Composer;
    exports.Document = Document.Document;
    exports.Schema = Schema.Schema;
    exports.YAMLError = errors.YAMLError;
    exports.YAMLParseError = errors.YAMLParseError;
    exports.YAMLWarning = errors.YAMLWarning;
    exports.Alias = Alias.Alias;
    exports.isAlias = identity2.isAlias;
    exports.isCollection = identity2.isCollection;
    exports.isDocument = identity2.isDocument;
    exports.isMap = identity2.isMap;
    exports.isNode = identity2.isNode;
    exports.isPair = identity2.isPair;
    exports.isScalar = identity2.isScalar;
    exports.isSeq = identity2.isSeq;
    exports.Pair = Pair.Pair;
    exports.Scalar = Scalar.Scalar;
    exports.YAMLMap = YAMLMap.YAMLMap;
    exports.YAMLSeq = YAMLSeq.YAMLSeq;
    exports.CST = cst;
    exports.Lexer = lexer.Lexer;
    exports.LineCounter = lineCounter.LineCounter;
    exports.Parser = parser.Parser;
    exports.parse = publicApi.parse;
    exports.parseAllDocuments = publicApi.parseAllDocuments;
    exports.parseDocument = publicApi.parseDocument;
    exports.stringify = publicApi.stringify;
    exports.visit = visit.visit;
    exports.visitAsync = visit.visitAsync;
  }
});

// node_modules/ajv/dist/compile/codegen/code.js
var require_code = __commonJS({
  "node_modules/ajv/dist/compile/codegen/code.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.regexpCode = exports.getEsmExportName = exports.getProperty = exports.safeStringify = exports.stringify = exports.strConcat = exports.addCodeArg = exports.str = exports._ = exports.nil = exports._Code = exports.Name = exports.IDENTIFIER = exports._CodeOrName = void 0;
    var _CodeOrName = class {
    };
    exports._CodeOrName = _CodeOrName;
    exports.IDENTIFIER = /^[a-z$_][a-z$_0-9]*$/i;
    var Name = class extends _CodeOrName {
      constructor(s) {
        super();
        if (!exports.IDENTIFIER.test(s))
          throw new Error("CodeGen: name must be a valid identifier");
        this.str = s;
      }
      toString() {
        return this.str;
      }
      emptyStr() {
        return false;
      }
      get names() {
        return { [this.str]: 1 };
      }
    };
    exports.Name = Name;
    var _Code = class extends _CodeOrName {
      constructor(code2) {
        super();
        this._items = typeof code2 === "string" ? [code2] : code2;
      }
      toString() {
        return this.str;
      }
      emptyStr() {
        if (this._items.length > 1)
          return false;
        const item = this._items[0];
        return item === "" || item === '""';
      }
      get str() {
        var _a;
        return (_a = this._str) !== null && _a !== void 0 ? _a : this._str = this._items.reduce((s, c) => `${s}${c}`, "");
      }
      get names() {
        var _a;
        return (_a = this._names) !== null && _a !== void 0 ? _a : this._names = this._items.reduce((names, c) => {
          if (c instanceof Name)
            names[c.str] = (names[c.str] || 0) + 1;
          return names;
        }, {});
      }
    };
    exports._Code = _Code;
    exports.nil = new _Code("");
    function _(strs, ...args) {
      const code2 = [strs[0]];
      let i = 0;
      while (i < args.length) {
        addCodeArg(code2, args[i]);
        code2.push(strs[++i]);
      }
      return new _Code(code2);
    }
    exports._ = _;
    var plus = new _Code("+");
    function str(strs, ...args) {
      const expr = [safeStringify(strs[0])];
      let i = 0;
      while (i < args.length) {
        expr.push(plus);
        addCodeArg(expr, args[i]);
        expr.push(plus, safeStringify(strs[++i]));
      }
      optimize(expr);
      return new _Code(expr);
    }
    exports.str = str;
    function addCodeArg(code2, arg) {
      if (arg instanceof _Code)
        code2.push(...arg._items);
      else if (arg instanceof Name)
        code2.push(arg);
      else
        code2.push(interpolate(arg));
    }
    exports.addCodeArg = addCodeArg;
    function optimize(expr) {
      let i = 1;
      while (i < expr.length - 1) {
        if (expr[i] === plus) {
          const res = mergeExprItems(expr[i - 1], expr[i + 1]);
          if (res !== void 0) {
            expr.splice(i - 1, 3, res);
            continue;
          }
          expr[i++] = "+";
        }
        i++;
      }
    }
    function mergeExprItems(a, b) {
      if (b === '""')
        return a;
      if (a === '""')
        return b;
      if (typeof a == "string") {
        if (b instanceof Name || a[a.length - 1] !== '"')
          return;
        if (typeof b != "string")
          return `${a.slice(0, -1)}${b}"`;
        if (b[0] === '"')
          return a.slice(0, -1) + b.slice(1);
        return;
      }
      if (typeof b == "string" && b[0] === '"' && !(a instanceof Name))
        return `"${a}${b.slice(1)}`;
      return;
    }
    function strConcat(c1, c2) {
      return c2.emptyStr() ? c1 : c1.emptyStr() ? c2 : str`${c1}${c2}`;
    }
    exports.strConcat = strConcat;
    function interpolate(x) {
      return typeof x == "number" || typeof x == "boolean" || x === null ? x : safeStringify(Array.isArray(x) ? x.join(",") : x);
    }
    function stringify9(x) {
      return new _Code(safeStringify(x));
    }
    exports.stringify = stringify9;
    function safeStringify(x) {
      return JSON.stringify(x).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
    }
    exports.safeStringify = safeStringify;
    function getProperty(key) {
      return typeof key == "string" && exports.IDENTIFIER.test(key) ? new _Code(`.${key}`) : _`[${key}]`;
    }
    exports.getProperty = getProperty;
    function getEsmExportName(key) {
      if (typeof key == "string" && exports.IDENTIFIER.test(key)) {
        return new _Code(`${key}`);
      }
      throw new Error(`CodeGen: invalid export name: ${key}, use explicit $id name mapping`);
    }
    exports.getEsmExportName = getEsmExportName;
    function regexpCode(rx) {
      return new _Code(rx.toString());
    }
    exports.regexpCode = regexpCode;
  }
});

// node_modules/ajv/dist/compile/codegen/scope.js
var require_scope = __commonJS({
  "node_modules/ajv/dist/compile/codegen/scope.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ValueScope = exports.ValueScopeName = exports.Scope = exports.varKinds = exports.UsedValueState = void 0;
    var code_1 = require_code();
    var ValueError = class extends Error {
      constructor(name2) {
        super(`CodeGen: "code" for ${name2} not defined`);
        this.value = name2.value;
      }
    };
    var UsedValueState;
    (function(UsedValueState2) {
      UsedValueState2[UsedValueState2["Started"] = 0] = "Started";
      UsedValueState2[UsedValueState2["Completed"] = 1] = "Completed";
    })(UsedValueState || (exports.UsedValueState = UsedValueState = {}));
    exports.varKinds = {
      const: new code_1.Name("const"),
      let: new code_1.Name("let"),
      var: new code_1.Name("var")
    };
    var Scope = class {
      constructor({ prefixes, parent } = {}) {
        this._names = {};
        this._prefixes = prefixes;
        this._parent = parent;
      }
      toName(nameOrPrefix) {
        return nameOrPrefix instanceof code_1.Name ? nameOrPrefix : this.name(nameOrPrefix);
      }
      name(prefix2) {
        return new code_1.Name(this._newName(prefix2));
      }
      _newName(prefix2) {
        const ng = this._names[prefix2] || this._nameGroup(prefix2);
        return `${prefix2}${ng.index++}`;
      }
      _nameGroup(prefix2) {
        var _a, _b;
        if (((_b = (_a = this._parent) === null || _a === void 0 ? void 0 : _a._prefixes) === null || _b === void 0 ? void 0 : _b.has(prefix2)) || this._prefixes && !this._prefixes.has(prefix2)) {
          throw new Error(`CodeGen: prefix "${prefix2}" is not allowed in this scope`);
        }
        return this._names[prefix2] = { prefix: prefix2, index: 0 };
      }
    };
    exports.Scope = Scope;
    var ValueScopeName = class extends code_1.Name {
      constructor(prefix2, nameStr) {
        super(nameStr);
        this.prefix = prefix2;
      }
      setValue(value, { property, itemIndex }) {
        this.value = value;
        this.scopePath = (0, code_1._)`.${new code_1.Name(property)}[${itemIndex}]`;
      }
    };
    exports.ValueScopeName = ValueScopeName;
    var line2 = (0, code_1._)`\n`;
    var ValueScope = class extends Scope {
      constructor(opts) {
        super(opts);
        this._values = {};
        this._scope = opts.scope;
        this.opts = { ...opts, _n: opts.lines ? line2 : code_1.nil };
      }
      get() {
        return this._scope;
      }
      name(prefix2) {
        return new ValueScopeName(prefix2, this._newName(prefix2));
      }
      value(nameOrPrefix, value) {
        var _a;
        if (value.ref === void 0)
          throw new Error("CodeGen: ref must be passed in value");
        const name2 = this.toName(nameOrPrefix);
        const { prefix: prefix2 } = name2;
        const valueKey = (_a = value.key) !== null && _a !== void 0 ? _a : value.ref;
        let vs = this._values[prefix2];
        if (vs) {
          const _name = vs.get(valueKey);
          if (_name)
            return _name;
        } else {
          vs = this._values[prefix2] = /* @__PURE__ */ new Map();
        }
        vs.set(valueKey, name2);
        const s = this._scope[prefix2] || (this._scope[prefix2] = []);
        const itemIndex = s.length;
        s[itemIndex] = value.ref;
        name2.setValue(value, { property: prefix2, itemIndex });
        return name2;
      }
      getValue(prefix2, keyOrRef) {
        const vs = this._values[prefix2];
        if (!vs)
          return;
        return vs.get(keyOrRef);
      }
      scopeRefs(scopeName, values = this._values) {
        return this._reduceValues(values, (name2) => {
          if (name2.scopePath === void 0)
            throw new Error(`CodeGen: name "${name2}" has no value`);
          return (0, code_1._)`${scopeName}${name2.scopePath}`;
        });
      }
      scopeCode(values = this._values, usedValues, getCode) {
        return this._reduceValues(values, (name2) => {
          if (name2.value === void 0)
            throw new Error(`CodeGen: name "${name2}" has no value`);
          return name2.value.code;
        }, usedValues, getCode);
      }
      _reduceValues(values, valueCode, usedValues = {}, getCode) {
        let code2 = code_1.nil;
        for (const prefix2 in values) {
          const vs = values[prefix2];
          if (!vs)
            continue;
          const nameSet = usedValues[prefix2] = usedValues[prefix2] || /* @__PURE__ */ new Map();
          vs.forEach((name2) => {
            if (nameSet.has(name2))
              return;
            nameSet.set(name2, UsedValueState.Started);
            let c = valueCode(name2);
            if (c) {
              const def = this.opts.es5 ? exports.varKinds.var : exports.varKinds.const;
              code2 = (0, code_1._)`${code2}${def} ${name2} = ${c};${this.opts._n}`;
            } else if (c = getCode === null || getCode === void 0 ? void 0 : getCode(name2)) {
              code2 = (0, code_1._)`${code2}${c}${this.opts._n}`;
            } else {
              throw new ValueError(name2);
            }
            nameSet.set(name2, UsedValueState.Completed);
          });
        }
        return code2;
      }
    };
    exports.ValueScope = ValueScope;
  }
});

// node_modules/ajv/dist/compile/codegen/index.js
var require_codegen = __commonJS({
  "node_modules/ajv/dist/compile/codegen/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.or = exports.and = exports.not = exports.CodeGen = exports.operators = exports.varKinds = exports.ValueScopeName = exports.ValueScope = exports.Scope = exports.Name = exports.regexpCode = exports.stringify = exports.getProperty = exports.nil = exports.strConcat = exports.str = exports._ = void 0;
    var code_1 = require_code();
    var scope_1 = require_scope();
    var code_2 = require_code();
    Object.defineProperty(exports, "_", { enumerable: true, get: function() {
      return code_2._;
    } });
    Object.defineProperty(exports, "str", { enumerable: true, get: function() {
      return code_2.str;
    } });
    Object.defineProperty(exports, "strConcat", { enumerable: true, get: function() {
      return code_2.strConcat;
    } });
    Object.defineProperty(exports, "nil", { enumerable: true, get: function() {
      return code_2.nil;
    } });
    Object.defineProperty(exports, "getProperty", { enumerable: true, get: function() {
      return code_2.getProperty;
    } });
    Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
      return code_2.stringify;
    } });
    Object.defineProperty(exports, "regexpCode", { enumerable: true, get: function() {
      return code_2.regexpCode;
    } });
    Object.defineProperty(exports, "Name", { enumerable: true, get: function() {
      return code_2.Name;
    } });
    var scope_2 = require_scope();
    Object.defineProperty(exports, "Scope", { enumerable: true, get: function() {
      return scope_2.Scope;
    } });
    Object.defineProperty(exports, "ValueScope", { enumerable: true, get: function() {
      return scope_2.ValueScope;
    } });
    Object.defineProperty(exports, "ValueScopeName", { enumerable: true, get: function() {
      return scope_2.ValueScopeName;
    } });
    Object.defineProperty(exports, "varKinds", { enumerable: true, get: function() {
      return scope_2.varKinds;
    } });
    exports.operators = {
      GT: new code_1._Code(">"),
      GTE: new code_1._Code(">="),
      LT: new code_1._Code("<"),
      LTE: new code_1._Code("<="),
      EQ: new code_1._Code("==="),
      NEQ: new code_1._Code("!=="),
      NOT: new code_1._Code("!"),
      OR: new code_1._Code("||"),
      AND: new code_1._Code("&&"),
      ADD: new code_1._Code("+")
    };
    var Node = class {
      optimizeNodes() {
        return this;
      }
      optimizeNames(_names, _constants) {
        return this;
      }
    };
    var Def = class extends Node {
      constructor(varKind, name2, rhs) {
        super();
        this.varKind = varKind;
        this.name = name2;
        this.rhs = rhs;
      }
      render({ es5, _n }) {
        const varKind = es5 ? scope_1.varKinds.var : this.varKind;
        const rhs = this.rhs === void 0 ? "" : ` = ${this.rhs}`;
        return `${varKind} ${this.name}${rhs};` + _n;
      }
      optimizeNames(names, constants) {
        if (!names[this.name.str])
          return;
        if (this.rhs)
          this.rhs = optimizeExpr(this.rhs, names, constants);
        return this;
      }
      get names() {
        return this.rhs instanceof code_1._CodeOrName ? this.rhs.names : {};
      }
    };
    var Assign = class extends Node {
      constructor(lhs, rhs, sideEffects) {
        super();
        this.lhs = lhs;
        this.rhs = rhs;
        this.sideEffects = sideEffects;
      }
      render({ _n }) {
        return `${this.lhs} = ${this.rhs};` + _n;
      }
      optimizeNames(names, constants) {
        if (this.lhs instanceof code_1.Name && !names[this.lhs.str] && !this.sideEffects)
          return;
        this.rhs = optimizeExpr(this.rhs, names, constants);
        return this;
      }
      get names() {
        const names = this.lhs instanceof code_1.Name ? {} : { ...this.lhs.names };
        return addExprNames(names, this.rhs);
      }
    };
    var AssignOp = class extends Assign {
      constructor(lhs, op, rhs, sideEffects) {
        super(lhs, rhs, sideEffects);
        this.op = op;
      }
      render({ _n }) {
        return `${this.lhs} ${this.op}= ${this.rhs};` + _n;
      }
    };
    var Label = class extends Node {
      constructor(label) {
        super();
        this.label = label;
        this.names = {};
      }
      render({ _n }) {
        return `${this.label}:` + _n;
      }
    };
    var Break = class extends Node {
      constructor(label) {
        super();
        this.label = label;
        this.names = {};
      }
      render({ _n }) {
        const label = this.label ? ` ${this.label}` : "";
        return `break${label};` + _n;
      }
    };
    var Throw = class extends Node {
      constructor(error) {
        super();
        this.error = error;
      }
      render({ _n }) {
        return `throw ${this.error};` + _n;
      }
      get names() {
        return this.error.names;
      }
    };
    var AnyCode = class extends Node {
      constructor(code2) {
        super();
        this.code = code2;
      }
      render({ _n }) {
        return `${this.code};` + _n;
      }
      optimizeNodes() {
        return `${this.code}` ? this : void 0;
      }
      optimizeNames(names, constants) {
        this.code = optimizeExpr(this.code, names, constants);
        return this;
      }
      get names() {
        return this.code instanceof code_1._CodeOrName ? this.code.names : {};
      }
    };
    var ParentNode = class extends Node {
      constructor(nodes = []) {
        super();
        this.nodes = nodes;
      }
      render(opts) {
        return this.nodes.reduce((code2, n3) => code2 + n3.render(opts), "");
      }
      optimizeNodes() {
        const { nodes } = this;
        let i = nodes.length;
        while (i--) {
          const n3 = nodes[i].optimizeNodes();
          if (Array.isArray(n3))
            nodes.splice(i, 1, ...n3);
          else if (n3)
            nodes[i] = n3;
          else
            nodes.splice(i, 1);
        }
        return nodes.length > 0 ? this : void 0;
      }
      optimizeNames(names, constants) {
        const { nodes } = this;
        let i = nodes.length;
        while (i--) {
          const n3 = nodes[i];
          if (n3.optimizeNames(names, constants))
            continue;
          subtractNames(names, n3.names);
          nodes.splice(i, 1);
        }
        return nodes.length > 0 ? this : void 0;
      }
      get names() {
        return this.nodes.reduce((names, n3) => addNames(names, n3.names), {});
      }
    };
    var BlockNode = class extends ParentNode {
      render(opts) {
        return "{" + opts._n + super.render(opts) + "}" + opts._n;
      }
    };
    var Root = class extends ParentNode {
    };
    var Else = class extends BlockNode {
    };
    Else.kind = "else";
    var If = class _If extends BlockNode {
      constructor(condition, nodes) {
        super(nodes);
        this.condition = condition;
      }
      render(opts) {
        let code2 = `if(${this.condition})` + super.render(opts);
        if (this.else)
          code2 += "else " + this.else.render(opts);
        return code2;
      }
      optimizeNodes() {
        super.optimizeNodes();
        const cond = this.condition;
        if (cond === true)
          return this.nodes;
        let e = this.else;
        if (e) {
          const ns = e.optimizeNodes();
          e = this.else = Array.isArray(ns) ? new Else(ns) : ns;
        }
        if (e) {
          if (cond === false)
            return e instanceof _If ? e : e.nodes;
          if (this.nodes.length)
            return this;
          return new _If(not(cond), e instanceof _If ? [e] : e.nodes);
        }
        if (cond === false || !this.nodes.length)
          return void 0;
        return this;
      }
      optimizeNames(names, constants) {
        var _a;
        this.else = (_a = this.else) === null || _a === void 0 ? void 0 : _a.optimizeNames(names, constants);
        if (!(super.optimizeNames(names, constants) || this.else))
          return;
        this.condition = optimizeExpr(this.condition, names, constants);
        return this;
      }
      get names() {
        const names = super.names;
        addExprNames(names, this.condition);
        if (this.else)
          addNames(names, this.else.names);
        return names;
      }
    };
    If.kind = "if";
    var For = class extends BlockNode {
    };
    For.kind = "for";
    var ForLoop = class extends For {
      constructor(iteration) {
        super();
        this.iteration = iteration;
      }
      render(opts) {
        return `for(${this.iteration})` + super.render(opts);
      }
      optimizeNames(names, constants) {
        if (!super.optimizeNames(names, constants))
          return;
        this.iteration = optimizeExpr(this.iteration, names, constants);
        return this;
      }
      get names() {
        return addNames(super.names, this.iteration.names);
      }
    };
    var ForRange = class extends For {
      constructor(varKind, name2, from, to) {
        super();
        this.varKind = varKind;
        this.name = name2;
        this.from = from;
        this.to = to;
      }
      render(opts) {
        const varKind = opts.es5 ? scope_1.varKinds.var : this.varKind;
        const { name: name2, from, to } = this;
        return `for(${varKind} ${name2}=${from}; ${name2}<${to}; ${name2}++)` + super.render(opts);
      }
      get names() {
        const names = addExprNames(super.names, this.from);
        return addExprNames(names, this.to);
      }
    };
    var ForIter = class extends For {
      constructor(loop, varKind, name2, iterable) {
        super();
        this.loop = loop;
        this.varKind = varKind;
        this.name = name2;
        this.iterable = iterable;
      }
      render(opts) {
        return `for(${this.varKind} ${this.name} ${this.loop} ${this.iterable})` + super.render(opts);
      }
      optimizeNames(names, constants) {
        if (!super.optimizeNames(names, constants))
          return;
        this.iterable = optimizeExpr(this.iterable, names, constants);
        return this;
      }
      get names() {
        return addNames(super.names, this.iterable.names);
      }
    };
    var Func = class extends BlockNode {
      constructor(name2, args, async) {
        super();
        this.name = name2;
        this.args = args;
        this.async = async;
      }
      render(opts) {
        const _async = this.async ? "async " : "";
        return `${_async}function ${this.name}(${this.args})` + super.render(opts);
      }
    };
    Func.kind = "func";
    var Return = class extends ParentNode {
      render(opts) {
        return "return " + super.render(opts);
      }
    };
    Return.kind = "return";
    var Try = class extends BlockNode {
      render(opts) {
        let code2 = "try" + super.render(opts);
        if (this.catch)
          code2 += this.catch.render(opts);
        if (this.finally)
          code2 += this.finally.render(opts);
        return code2;
      }
      optimizeNodes() {
        var _a, _b;
        super.optimizeNodes();
        (_a = this.catch) === null || _a === void 0 ? void 0 : _a.optimizeNodes();
        (_b = this.finally) === null || _b === void 0 ? void 0 : _b.optimizeNodes();
        return this;
      }
      optimizeNames(names, constants) {
        var _a, _b;
        super.optimizeNames(names, constants);
        (_a = this.catch) === null || _a === void 0 ? void 0 : _a.optimizeNames(names, constants);
        (_b = this.finally) === null || _b === void 0 ? void 0 : _b.optimizeNames(names, constants);
        return this;
      }
      get names() {
        const names = super.names;
        if (this.catch)
          addNames(names, this.catch.names);
        if (this.finally)
          addNames(names, this.finally.names);
        return names;
      }
    };
    var Catch = class extends BlockNode {
      constructor(error) {
        super();
        this.error = error;
      }
      render(opts) {
        return `catch(${this.error})` + super.render(opts);
      }
    };
    Catch.kind = "catch";
    var Finally = class extends BlockNode {
      render(opts) {
        return "finally" + super.render(opts);
      }
    };
    Finally.kind = "finally";
    var CodeGen = class {
      constructor(extScope, opts = {}) {
        this._values = {};
        this._blockStarts = [];
        this._constants = {};
        this.opts = { ...opts, _n: opts.lines ? "\n" : "" };
        this._extScope = extScope;
        this._scope = new scope_1.Scope({ parent: extScope });
        this._nodes = [new Root()];
      }
      toString() {
        return this._root.render(this.opts);
      }
      // returns unique name in the internal scope
      name(prefix2) {
        return this._scope.name(prefix2);
      }
      // reserves unique name in the external scope
      scopeName(prefix2) {
        return this._extScope.name(prefix2);
      }
      // reserves unique name in the external scope and assigns value to it
      scopeValue(prefixOrName, value) {
        const name2 = this._extScope.value(prefixOrName, value);
        const vs = this._values[name2.prefix] || (this._values[name2.prefix] = /* @__PURE__ */ new Set());
        vs.add(name2);
        return name2;
      }
      getScopeValue(prefix2, keyOrRef) {
        return this._extScope.getValue(prefix2, keyOrRef);
      }
      // return code that assigns values in the external scope to the names that are used internally
      // (same names that were returned by gen.scopeName or gen.scopeValue)
      scopeRefs(scopeName) {
        return this._extScope.scopeRefs(scopeName, this._values);
      }
      scopeCode() {
        return this._extScope.scopeCode(this._values);
      }
      _def(varKind, nameOrPrefix, rhs, constant) {
        const name2 = this._scope.toName(nameOrPrefix);
        if (rhs !== void 0 && constant)
          this._constants[name2.str] = rhs;
        this._leafNode(new Def(varKind, name2, rhs));
        return name2;
      }
      // `const` declaration (`var` in es5 mode)
      const(nameOrPrefix, rhs, _constant) {
        return this._def(scope_1.varKinds.const, nameOrPrefix, rhs, _constant);
      }
      // `let` declaration with optional assignment (`var` in es5 mode)
      let(nameOrPrefix, rhs, _constant) {
        return this._def(scope_1.varKinds.let, nameOrPrefix, rhs, _constant);
      }
      // `var` declaration with optional assignment
      var(nameOrPrefix, rhs, _constant) {
        return this._def(scope_1.varKinds.var, nameOrPrefix, rhs, _constant);
      }
      // assignment code
      assign(lhs, rhs, sideEffects) {
        return this._leafNode(new Assign(lhs, rhs, sideEffects));
      }
      // `+=` code
      add(lhs, rhs) {
        return this._leafNode(new AssignOp(lhs, exports.operators.ADD, rhs));
      }
      // appends passed SafeExpr to code or executes Block
      code(c) {
        if (typeof c == "function")
          c();
        else if (c !== code_1.nil)
          this._leafNode(new AnyCode(c));
        return this;
      }
      // returns code for object literal for the passed argument list of key-value pairs
      object(...keyValues) {
        const code2 = ["{"];
        for (const [key, value] of keyValues) {
          if (code2.length > 1)
            code2.push(",");
          code2.push(key);
          if (key !== value || this.opts.es5) {
            code2.push(":");
            (0, code_1.addCodeArg)(code2, value);
          }
        }
        code2.push("}");
        return new code_1._Code(code2);
      }
      // `if` clause (or statement if `thenBody` and, optionally, `elseBody` are passed)
      if(condition, thenBody, elseBody) {
        this._blockNode(new If(condition));
        if (thenBody && elseBody) {
          this.code(thenBody).else().code(elseBody).endIf();
        } else if (thenBody) {
          this.code(thenBody).endIf();
        } else if (elseBody) {
          throw new Error('CodeGen: "else" body without "then" body');
        }
        return this;
      }
      // `else if` clause - invalid without `if` or after `else` clauses
      elseIf(condition) {
        return this._elseNode(new If(condition));
      }
      // `else` clause - only valid after `if` or `else if` clauses
      else() {
        return this._elseNode(new Else());
      }
      // end `if` statement (needed if gen.if was used only with condition)
      endIf() {
        return this._endBlockNode(If, Else);
      }
      _for(node, forBody) {
        this._blockNode(node);
        if (forBody)
          this.code(forBody).endFor();
        return this;
      }
      // a generic `for` clause (or statement if `forBody` is passed)
      for(iteration, forBody) {
        return this._for(new ForLoop(iteration), forBody);
      }
      // `for` statement for a range of values
      forRange(nameOrPrefix, from, to, forBody, varKind = this.opts.es5 ? scope_1.varKinds.var : scope_1.varKinds.let) {
        const name2 = this._scope.toName(nameOrPrefix);
        return this._for(new ForRange(varKind, name2, from, to), () => forBody(name2));
      }
      // `for-of` statement (in es5 mode replace with a normal for loop)
      forOf(nameOrPrefix, iterable, forBody, varKind = scope_1.varKinds.const) {
        const name2 = this._scope.toName(nameOrPrefix);
        if (this.opts.es5) {
          const arr = iterable instanceof code_1.Name ? iterable : this.var("_arr", iterable);
          return this.forRange("_i", 0, (0, code_1._)`${arr}.length`, (i) => {
            this.var(name2, (0, code_1._)`${arr}[${i}]`);
            forBody(name2);
          });
        }
        return this._for(new ForIter("of", varKind, name2, iterable), () => forBody(name2));
      }
      // `for-in` statement.
      // With option `ownProperties` replaced with a `for-of` loop for object keys
      forIn(nameOrPrefix, obj, forBody, varKind = this.opts.es5 ? scope_1.varKinds.var : scope_1.varKinds.const) {
        if (this.opts.ownProperties) {
          return this.forOf(nameOrPrefix, (0, code_1._)`Object.keys(${obj})`, forBody);
        }
        const name2 = this._scope.toName(nameOrPrefix);
        return this._for(new ForIter("in", varKind, name2, obj), () => forBody(name2));
      }
      // end `for` loop
      endFor() {
        return this._endBlockNode(For);
      }
      // `label` statement
      label(label) {
        return this._leafNode(new Label(label));
      }
      // `break` statement
      break(label) {
        return this._leafNode(new Break(label));
      }
      // `return` statement
      return(value) {
        const node = new Return();
        this._blockNode(node);
        this.code(value);
        if (node.nodes.length !== 1)
          throw new Error('CodeGen: "return" should have one node');
        return this._endBlockNode(Return);
      }
      // `try` statement
      try(tryBody, catchCode, finallyCode) {
        if (!catchCode && !finallyCode)
          throw new Error('CodeGen: "try" without "catch" and "finally"');
        const node = new Try();
        this._blockNode(node);
        this.code(tryBody);
        if (catchCode) {
          const error = this.name("e");
          this._currNode = node.catch = new Catch(error);
          catchCode(error);
        }
        if (finallyCode) {
          this._currNode = node.finally = new Finally();
          this.code(finallyCode);
        }
        return this._endBlockNode(Catch, Finally);
      }
      // `throw` statement
      throw(error) {
        return this._leafNode(new Throw(error));
      }
      // start self-balancing block
      block(body2, nodeCount) {
        this._blockStarts.push(this._nodes.length);
        if (body2)
          this.code(body2).endBlock(nodeCount);
        return this;
      }
      // end the current self-balancing block
      endBlock(nodeCount) {
        const len = this._blockStarts.pop();
        if (len === void 0)
          throw new Error("CodeGen: not in self-balancing block");
        const toClose = this._nodes.length - len;
        if (toClose < 0 || nodeCount !== void 0 && toClose !== nodeCount) {
          throw new Error(`CodeGen: wrong number of nodes: ${toClose} vs ${nodeCount} expected`);
        }
        this._nodes.length = len;
        return this;
      }
      // `function` heading (or definition if funcBody is passed)
      func(name2, args = code_1.nil, async, funcBody) {
        this._blockNode(new Func(name2, args, async));
        if (funcBody)
          this.code(funcBody).endFunc();
        return this;
      }
      // end function definition
      endFunc() {
        return this._endBlockNode(Func);
      }
      optimize(n3 = 1) {
        while (n3-- > 0) {
          this._root.optimizeNodes();
          this._root.optimizeNames(this._root.names, this._constants);
        }
      }
      _leafNode(node) {
        this._currNode.nodes.push(node);
        return this;
      }
      _blockNode(node) {
        this._currNode.nodes.push(node);
        this._nodes.push(node);
      }
      _endBlockNode(N1, N2) {
        const n3 = this._currNode;
        if (n3 instanceof N1 || N2 && n3 instanceof N2) {
          this._nodes.pop();
          return this;
        }
        throw new Error(`CodeGen: not in block "${N2 ? `${N1.kind}/${N2.kind}` : N1.kind}"`);
      }
      _elseNode(node) {
        const n3 = this._currNode;
        if (!(n3 instanceof If)) {
          throw new Error('CodeGen: "else" without "if"');
        }
        this._currNode = n3.else = node;
        return this;
      }
      get _root() {
        return this._nodes[0];
      }
      get _currNode() {
        const ns = this._nodes;
        return ns[ns.length - 1];
      }
      set _currNode(node) {
        const ns = this._nodes;
        ns[ns.length - 1] = node;
      }
    };
    exports.CodeGen = CodeGen;
    function addNames(names, from) {
      for (const n3 in from)
        names[n3] = (names[n3] || 0) + (from[n3] || 0);
      return names;
    }
    function addExprNames(names, from) {
      return from instanceof code_1._CodeOrName ? addNames(names, from.names) : names;
    }
    function optimizeExpr(expr, names, constants) {
      if (expr instanceof code_1.Name)
        return replaceName(expr);
      if (!canOptimize(expr))
        return expr;
      return new code_1._Code(expr._items.reduce((items, c) => {
        if (c instanceof code_1.Name)
          c = replaceName(c);
        if (c instanceof code_1._Code)
          items.push(...c._items);
        else
          items.push(c);
        return items;
      }, []));
      function replaceName(n3) {
        const c = constants[n3.str];
        if (c === void 0 || names[n3.str] !== 1)
          return n3;
        delete names[n3.str];
        return c;
      }
      function canOptimize(e) {
        return e instanceof code_1._Code && e._items.some((c) => c instanceof code_1.Name && names[c.str] === 1 && constants[c.str] !== void 0);
      }
    }
    function subtractNames(names, from) {
      for (const n3 in from)
        names[n3] = (names[n3] || 0) - (from[n3] || 0);
    }
    function not(x) {
      return typeof x == "boolean" || typeof x == "number" || x === null ? !x : (0, code_1._)`!${par(x)}`;
    }
    exports.not = not;
    var andCode = mappend(exports.operators.AND);
    function and(...args) {
      return args.reduce(andCode);
    }
    exports.and = and;
    var orCode = mappend(exports.operators.OR);
    function or(...args) {
      return args.reduce(orCode);
    }
    exports.or = or;
    function mappend(op) {
      return (x, y) => x === code_1.nil ? y : y === code_1.nil ? x : (0, code_1._)`${par(x)} ${op} ${par(y)}`;
    }
    function par(x) {
      return x instanceof code_1.Name ? x : (0, code_1._)`(${x})`;
    }
  }
});

// node_modules/ajv/dist/compile/util.js
var require_util = __commonJS({
  "node_modules/ajv/dist/compile/util.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.checkStrictMode = exports.getErrorPath = exports.Type = exports.useFunc = exports.setEvaluated = exports.evaluatedPropsToName = exports.mergeEvaluated = exports.eachItem = exports.unescapeJsonPointer = exports.escapeJsonPointer = exports.escapeFragment = exports.unescapeFragment = exports.schemaRefOrVal = exports.schemaHasRulesButRef = exports.schemaHasRules = exports.checkUnknownRules = exports.alwaysValidSchema = exports.toHash = void 0;
    var codegen_1 = require_codegen();
    var code_1 = require_code();
    function toHash(arr) {
      const hash = {};
      for (const item of arr)
        hash[item] = true;
      return hash;
    }
    exports.toHash = toHash;
    function alwaysValidSchema(it, schema) {
      if (typeof schema == "boolean")
        return schema;
      if (Object.keys(schema).length === 0)
        return true;
      checkUnknownRules(it, schema);
      return !schemaHasRules(schema, it.self.RULES.all);
    }
    exports.alwaysValidSchema = alwaysValidSchema;
    function checkUnknownRules(it, schema = it.schema) {
      const { opts, self } = it;
      if (!opts.strictSchema)
        return;
      if (typeof schema === "boolean")
        return;
      const rules2 = self.RULES.keywords;
      for (const key in schema) {
        if (!rules2[key])
          checkStrictMode(it, `unknown keyword: "${key}"`);
      }
    }
    exports.checkUnknownRules = checkUnknownRules;
    function schemaHasRules(schema, rules2) {
      if (typeof schema == "boolean")
        return !schema;
      for (const key in schema)
        if (rules2[key])
          return true;
      return false;
    }
    exports.schemaHasRules = schemaHasRules;
    function schemaHasRulesButRef(schema, RULES) {
      if (typeof schema == "boolean")
        return !schema;
      for (const key in schema)
        if (key !== "$ref" && RULES.all[key])
          return true;
      return false;
    }
    exports.schemaHasRulesButRef = schemaHasRulesButRef;
    function schemaRefOrVal({ topSchemaRef, schemaPath }, schema, keyword, $data) {
      if (!$data) {
        if (typeof schema == "number" || typeof schema == "boolean")
          return schema;
        if (typeof schema == "string")
          return (0, codegen_1._)`${schema}`;
      }
      return (0, codegen_1._)`${topSchemaRef}${schemaPath}${(0, codegen_1.getProperty)(keyword)}`;
    }
    exports.schemaRefOrVal = schemaRefOrVal;
    function unescapeFragment(str) {
      return unescapeJsonPointer(decodeURIComponent(str));
    }
    exports.unescapeFragment = unescapeFragment;
    function escapeFragment(str) {
      return encodeURIComponent(escapeJsonPointer(str));
    }
    exports.escapeFragment = escapeFragment;
    function escapeJsonPointer(str) {
      if (typeof str == "number")
        return `${str}`;
      return str.replace(/~/g, "~0").replace(/\//g, "~1");
    }
    exports.escapeJsonPointer = escapeJsonPointer;
    function unescapeJsonPointer(str) {
      return str.replace(/~1/g, "/").replace(/~0/g, "~");
    }
    exports.unescapeJsonPointer = unescapeJsonPointer;
    function eachItem(xs, f) {
      if (Array.isArray(xs)) {
        for (const x of xs)
          f(x);
      } else {
        f(xs);
      }
    }
    exports.eachItem = eachItem;
    function makeMergeEvaluated({ mergeNames, mergeToName, mergeValues, resultToName }) {
      return (gen, from, to, toName) => {
        const res = to === void 0 ? from : to instanceof codegen_1.Name ? (from instanceof codegen_1.Name ? mergeNames(gen, from, to) : mergeToName(gen, from, to), to) : from instanceof codegen_1.Name ? (mergeToName(gen, to, from), from) : mergeValues(from, to);
        return toName === codegen_1.Name && !(res instanceof codegen_1.Name) ? resultToName(gen, res) : res;
      };
    }
    exports.mergeEvaluated = {
      props: makeMergeEvaluated({
        mergeNames: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true && ${from} !== undefined`, () => {
          gen.if((0, codegen_1._)`${from} === true`, () => gen.assign(to, true), () => gen.assign(to, (0, codegen_1._)`${to} || {}`).code((0, codegen_1._)`Object.assign(${to}, ${from})`));
        }),
        mergeToName: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true`, () => {
          if (from === true) {
            gen.assign(to, true);
          } else {
            gen.assign(to, (0, codegen_1._)`${to} || {}`);
            setEvaluated(gen, to, from);
          }
        }),
        mergeValues: (from, to) => from === true ? true : { ...from, ...to },
        resultToName: evaluatedPropsToName
      }),
      items: makeMergeEvaluated({
        mergeNames: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true && ${from} !== undefined`, () => gen.assign(to, (0, codegen_1._)`${from} === true ? true : ${to} > ${from} ? ${to} : ${from}`)),
        mergeToName: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true`, () => gen.assign(to, from === true ? true : (0, codegen_1._)`${to} > ${from} ? ${to} : ${from}`)),
        mergeValues: (from, to) => from === true ? true : Math.max(from, to),
        resultToName: (gen, items) => gen.var("items", items)
      })
    };
    function evaluatedPropsToName(gen, ps) {
      if (ps === true)
        return gen.var("props", true);
      const props = gen.var("props", (0, codegen_1._)`{}`);
      if (ps !== void 0)
        setEvaluated(gen, props, ps);
      return props;
    }
    exports.evaluatedPropsToName = evaluatedPropsToName;
    function setEvaluated(gen, props, ps) {
      Object.keys(ps).forEach((p) => gen.assign((0, codegen_1._)`${props}${(0, codegen_1.getProperty)(p)}`, true));
    }
    exports.setEvaluated = setEvaluated;
    var snippets = {};
    function useFunc(gen, f) {
      return gen.scopeValue("func", {
        ref: f,
        code: snippets[f.code] || (snippets[f.code] = new code_1._Code(f.code))
      });
    }
    exports.useFunc = useFunc;
    var Type;
    (function(Type2) {
      Type2[Type2["Num"] = 0] = "Num";
      Type2[Type2["Str"] = 1] = "Str";
    })(Type || (exports.Type = Type = {}));
    function getErrorPath(dataProp, dataPropType, jsPropertySyntax) {
      if (dataProp instanceof codegen_1.Name) {
        const isNumber = dataPropType === Type.Num;
        return jsPropertySyntax ? isNumber ? (0, codegen_1._)`"[" + ${dataProp} + "]"` : (0, codegen_1._)`"['" + ${dataProp} + "']"` : isNumber ? (0, codegen_1._)`"/" + ${dataProp}` : (0, codegen_1._)`"/" + ${dataProp}.replace(/~/g, "~0").replace(/\\//g, "~1")`;
      }
      return jsPropertySyntax ? (0, codegen_1.getProperty)(dataProp).toString() : "/" + escapeJsonPointer(dataProp);
    }
    exports.getErrorPath = getErrorPath;
    function checkStrictMode(it, msg, mode = it.opts.strictSchema) {
      if (!mode)
        return;
      msg = `strict mode: ${msg}`;
      if (mode === true)
        throw new Error(msg);
      it.self.logger.warn(msg);
    }
    exports.checkStrictMode = checkStrictMode;
  }
});

// node_modules/ajv/dist/compile/names.js
var require_names = __commonJS({
  "node_modules/ajv/dist/compile/names.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var names = {
      // validation function arguments
      data: new codegen_1.Name("data"),
      // data passed to validation function
      // args passed from referencing schema
      valCxt: new codegen_1.Name("valCxt"),
      // validation/data context - should not be used directly, it is destructured to the names below
      instancePath: new codegen_1.Name("instancePath"),
      parentData: new codegen_1.Name("parentData"),
      parentDataProperty: new codegen_1.Name("parentDataProperty"),
      rootData: new codegen_1.Name("rootData"),
      // root data - same as the data passed to the first/top validation function
      dynamicAnchors: new codegen_1.Name("dynamicAnchors"),
      // used to support recursiveRef and dynamicRef
      // function scoped variables
      vErrors: new codegen_1.Name("vErrors"),
      // null or array of validation errors
      errors: new codegen_1.Name("errors"),
      // counter of validation errors
      this: new codegen_1.Name("this"),
      // "globals"
      self: new codegen_1.Name("self"),
      scope: new codegen_1.Name("scope"),
      // JTD serialize/parse name for JSON string and position
      json: new codegen_1.Name("json"),
      jsonPos: new codegen_1.Name("jsonPos"),
      jsonLen: new codegen_1.Name("jsonLen"),
      jsonPart: new codegen_1.Name("jsonPart")
    };
    exports.default = names;
  }
});

// node_modules/ajv/dist/compile/errors.js
var require_errors2 = __commonJS({
  "node_modules/ajv/dist/compile/errors.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.extendErrors = exports.resetErrorsCount = exports.reportExtraError = exports.reportError = exports.keyword$DataError = exports.keywordError = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var names_1 = require_names();
    exports.keywordError = {
      message: ({ keyword }) => (0, codegen_1.str)`must pass "${keyword}" keyword validation`
    };
    exports.keyword$DataError = {
      message: ({ keyword, schemaType }) => schemaType ? (0, codegen_1.str)`"${keyword}" keyword must be ${schemaType} ($data)` : (0, codegen_1.str)`"${keyword}" keyword is invalid ($data)`
    };
    function reportError(cxt, error = exports.keywordError, errorPaths, overrideAllErrors) {
      const { it } = cxt;
      const { gen, compositeRule, allErrors } = it;
      const errObj = errorObjectCode(cxt, error, errorPaths);
      if (overrideAllErrors !== null && overrideAllErrors !== void 0 ? overrideAllErrors : compositeRule || allErrors) {
        addError(gen, errObj);
      } else {
        returnErrors(it, (0, codegen_1._)`[${errObj}]`);
      }
    }
    exports.reportError = reportError;
    function reportExtraError(cxt, error = exports.keywordError, errorPaths) {
      const { it } = cxt;
      const { gen, compositeRule, allErrors } = it;
      const errObj = errorObjectCode(cxt, error, errorPaths);
      addError(gen, errObj);
      if (!(compositeRule || allErrors)) {
        returnErrors(it, names_1.default.vErrors);
      }
    }
    exports.reportExtraError = reportExtraError;
    function resetErrorsCount(gen, errsCount) {
      gen.assign(names_1.default.errors, errsCount);
      gen.if((0, codegen_1._)`${names_1.default.vErrors} !== null`, () => gen.if(errsCount, () => gen.assign((0, codegen_1._)`${names_1.default.vErrors}.length`, errsCount), () => gen.assign(names_1.default.vErrors, null)));
    }
    exports.resetErrorsCount = resetErrorsCount;
    function extendErrors({ gen, keyword, schemaValue, data, errsCount, it }) {
      if (errsCount === void 0)
        throw new Error("ajv implementation error");
      const err = gen.name("err");
      gen.forRange("i", errsCount, names_1.default.errors, (i) => {
        gen.const(err, (0, codegen_1._)`${names_1.default.vErrors}[${i}]`);
        gen.if((0, codegen_1._)`${err}.instancePath === undefined`, () => gen.assign((0, codegen_1._)`${err}.instancePath`, (0, codegen_1.strConcat)(names_1.default.instancePath, it.errorPath)));
        gen.assign((0, codegen_1._)`${err}.schemaPath`, (0, codegen_1.str)`${it.errSchemaPath}/${keyword}`);
        if (it.opts.verbose) {
          gen.assign((0, codegen_1._)`${err}.schema`, schemaValue);
          gen.assign((0, codegen_1._)`${err}.data`, data);
        }
      });
    }
    exports.extendErrors = extendErrors;
    function addError(gen, errObj) {
      const err = gen.const("err", errObj);
      gen.if((0, codegen_1._)`${names_1.default.vErrors} === null`, () => gen.assign(names_1.default.vErrors, (0, codegen_1._)`[${err}]`), (0, codegen_1._)`${names_1.default.vErrors}.push(${err})`);
      gen.code((0, codegen_1._)`${names_1.default.errors}++`);
    }
    function returnErrors(it, errs) {
      const { gen, validateName, schemaEnv } = it;
      if (schemaEnv.$async) {
        gen.throw((0, codegen_1._)`new ${it.ValidationError}(${errs})`);
      } else {
        gen.assign((0, codegen_1._)`${validateName}.errors`, errs);
        gen.return(false);
      }
    }
    var E = {
      keyword: new codegen_1.Name("keyword"),
      schemaPath: new codegen_1.Name("schemaPath"),
      // also used in JTD errors
      params: new codegen_1.Name("params"),
      propertyName: new codegen_1.Name("propertyName"),
      message: new codegen_1.Name("message"),
      schema: new codegen_1.Name("schema"),
      parentSchema: new codegen_1.Name("parentSchema")
    };
    function errorObjectCode(cxt, error, errorPaths) {
      const { createErrors } = cxt.it;
      if (createErrors === false)
        return (0, codegen_1._)`{}`;
      return errorObject(cxt, error, errorPaths);
    }
    function errorObject(cxt, error, errorPaths = {}) {
      const { gen, it } = cxt;
      const keyValues = [
        errorInstancePath(it, errorPaths),
        errorSchemaPath(cxt, errorPaths)
      ];
      extraErrorProps(cxt, error, keyValues);
      return gen.object(...keyValues);
    }
    function errorInstancePath({ errorPath }, { instancePath }) {
      const instPath = instancePath ? (0, codegen_1.str)`${errorPath}${(0, util_1.getErrorPath)(instancePath, util_1.Type.Str)}` : errorPath;
      return [names_1.default.instancePath, (0, codegen_1.strConcat)(names_1.default.instancePath, instPath)];
    }
    function errorSchemaPath({ keyword, it: { errSchemaPath } }, { schemaPath, parentSchema }) {
      let schPath = parentSchema ? errSchemaPath : (0, codegen_1.str)`${errSchemaPath}/${keyword}`;
      if (schemaPath) {
        schPath = (0, codegen_1.str)`${schPath}${(0, util_1.getErrorPath)(schemaPath, util_1.Type.Str)}`;
      }
      return [E.schemaPath, schPath];
    }
    function extraErrorProps(cxt, { params: params3, message }, keyValues) {
      const { keyword, data, schemaValue, it } = cxt;
      const { opts, propertyName, topSchemaRef, schemaPath } = it;
      keyValues.push([E.keyword, keyword], [E.params, typeof params3 == "function" ? params3(cxt) : params3 || (0, codegen_1._)`{}`]);
      if (opts.messages) {
        keyValues.push([E.message, typeof message == "function" ? message(cxt) : message]);
      }
      if (opts.verbose) {
        keyValues.push([E.schema, schemaValue], [E.parentSchema, (0, codegen_1._)`${topSchemaRef}${schemaPath}`], [names_1.default.data, data]);
      }
      if (propertyName)
        keyValues.push([E.propertyName, propertyName]);
    }
  }
});

// node_modules/ajv/dist/compile/validate/boolSchema.js
var require_boolSchema = __commonJS({
  "node_modules/ajv/dist/compile/validate/boolSchema.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.boolOrEmptySchema = exports.topBoolOrEmptySchema = void 0;
    var errors_1 = require_errors2();
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var boolError = {
      message: "boolean schema is false"
    };
    function topBoolOrEmptySchema(it) {
      const { gen, schema, validateName } = it;
      if (schema === false) {
        falseSchemaError(it, false);
      } else if (typeof schema == "object" && schema.$async === true) {
        gen.return(names_1.default.data);
      } else {
        gen.assign((0, codegen_1._)`${validateName}.errors`, null);
        gen.return(true);
      }
    }
    exports.topBoolOrEmptySchema = topBoolOrEmptySchema;
    function boolOrEmptySchema(it, valid) {
      const { gen, schema } = it;
      if (schema === false) {
        gen.var(valid, false);
        falseSchemaError(it);
      } else {
        gen.var(valid, true);
      }
    }
    exports.boolOrEmptySchema = boolOrEmptySchema;
    function falseSchemaError(it, overrideAllErrors) {
      const { gen, data } = it;
      const cxt = {
        gen,
        keyword: "false schema",
        data,
        schema: false,
        schemaCode: false,
        schemaValue: false,
        params: {},
        it
      };
      (0, errors_1.reportError)(cxt, boolError, void 0, overrideAllErrors);
    }
  }
});

// node_modules/ajv/dist/compile/rules.js
var require_rules = __commonJS({
  "node_modules/ajv/dist/compile/rules.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getRules = exports.isJSONType = void 0;
    var _jsonTypes = ["string", "number", "integer", "boolean", "null", "object", "array"];
    var jsonTypes = new Set(_jsonTypes);
    function isJSONType(x) {
      return typeof x == "string" && jsonTypes.has(x);
    }
    exports.isJSONType = isJSONType;
    function getRules() {
      const groups2 = {
        number: { type: "number", rules: [] },
        string: { type: "string", rules: [] },
        array: { type: "array", rules: [] },
        object: { type: "object", rules: [] }
      };
      return {
        types: { ...groups2, integer: true, boolean: true, null: true },
        rules: [{ rules: [] }, groups2.number, groups2.string, groups2.array, groups2.object],
        post: { rules: [] },
        all: {},
        keywords: {}
      };
    }
    exports.getRules = getRules;
  }
});

// node_modules/ajv/dist/compile/validate/applicability.js
var require_applicability = __commonJS({
  "node_modules/ajv/dist/compile/validate/applicability.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.shouldUseRule = exports.shouldUseGroup = exports.schemaHasRulesForType = void 0;
    function schemaHasRulesForType({ schema, self }, type) {
      const group = self.RULES.types[type];
      return group && group !== true && shouldUseGroup(schema, group);
    }
    exports.schemaHasRulesForType = schemaHasRulesForType;
    function shouldUseGroup(schema, group) {
      return group.rules.some((rule) => shouldUseRule(schema, rule));
    }
    exports.shouldUseGroup = shouldUseGroup;
    function shouldUseRule(schema, rule) {
      var _a;
      return schema[rule.keyword] !== void 0 || ((_a = rule.definition.implements) === null || _a === void 0 ? void 0 : _a.some((kwd) => schema[kwd] !== void 0));
    }
    exports.shouldUseRule = shouldUseRule;
  }
});

// node_modules/ajv/dist/compile/validate/dataType.js
var require_dataType = __commonJS({
  "node_modules/ajv/dist/compile/validate/dataType.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.reportTypeError = exports.checkDataTypes = exports.checkDataType = exports.coerceAndCheckDataType = exports.getJSONTypes = exports.getSchemaTypes = exports.DataType = void 0;
    var rules_1 = require_rules();
    var applicability_1 = require_applicability();
    var errors_1 = require_errors2();
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var DataType;
    (function(DataType2) {
      DataType2[DataType2["Correct"] = 0] = "Correct";
      DataType2[DataType2["Wrong"] = 1] = "Wrong";
    })(DataType || (exports.DataType = DataType = {}));
    function getSchemaTypes(schema) {
      const types = getJSONTypes(schema.type);
      const hasNull = types.includes("null");
      if (hasNull) {
        if (schema.nullable === false)
          throw new Error("type: null contradicts nullable: false");
      } else {
        if (!types.length && schema.nullable !== void 0) {
          throw new Error('"nullable" cannot be used without "type"');
        }
        if (schema.nullable === true)
          types.push("null");
      }
      return types;
    }
    exports.getSchemaTypes = getSchemaTypes;
    function getJSONTypes(ts) {
      const types = Array.isArray(ts) ? ts : ts ? [ts] : [];
      if (types.every(rules_1.isJSONType))
        return types;
      throw new Error("type must be JSONType or JSONType[]: " + types.join(","));
    }
    exports.getJSONTypes = getJSONTypes;
    function coerceAndCheckDataType(it, types) {
      const { gen, data, opts } = it;
      const coerceTo = coerceToTypes(types, opts.coerceTypes);
      const checkTypes = types.length > 0 && !(coerceTo.length === 0 && types.length === 1 && (0, applicability_1.schemaHasRulesForType)(it, types[0]));
      if (checkTypes) {
        const wrongType = checkDataTypes(types, data, opts.strictNumbers, DataType.Wrong);
        gen.if(wrongType, () => {
          if (coerceTo.length)
            coerceData(it, types, coerceTo);
          else
            reportTypeError(it);
        });
      }
      return checkTypes;
    }
    exports.coerceAndCheckDataType = coerceAndCheckDataType;
    var COERCIBLE = /* @__PURE__ */ new Set(["string", "number", "integer", "boolean", "null"]);
    function coerceToTypes(types, coerceTypes) {
      return coerceTypes ? types.filter((t) => COERCIBLE.has(t) || coerceTypes === "array" && t === "array") : [];
    }
    function coerceData(it, types, coerceTo) {
      const { gen, data, opts } = it;
      const dataType = gen.let("dataType", (0, codegen_1._)`typeof ${data}`);
      const coerced = gen.let("coerced", (0, codegen_1._)`undefined`);
      if (opts.coerceTypes === "array") {
        gen.if((0, codegen_1._)`${dataType} == 'object' && Array.isArray(${data}) && ${data}.length == 1`, () => gen.assign(data, (0, codegen_1._)`${data}[0]`).assign(dataType, (0, codegen_1._)`typeof ${data}`).if(checkDataTypes(types, data, opts.strictNumbers), () => gen.assign(coerced, data)));
      }
      gen.if((0, codegen_1._)`${coerced} !== undefined`);
      for (const t of coerceTo) {
        if (COERCIBLE.has(t) || t === "array" && opts.coerceTypes === "array") {
          coerceSpecificType(t);
        }
      }
      gen.else();
      reportTypeError(it);
      gen.endIf();
      gen.if((0, codegen_1._)`${coerced} !== undefined`, () => {
        gen.assign(data, coerced);
        assignParentData(it, coerced);
      });
      function coerceSpecificType(t) {
        switch (t) {
          case "string":
            gen.elseIf((0, codegen_1._)`${dataType} == "number" || ${dataType} == "boolean"`).assign(coerced, (0, codegen_1._)`"" + ${data}`).elseIf((0, codegen_1._)`${data} === null`).assign(coerced, (0, codegen_1._)`""`);
            return;
          case "number":
            gen.elseIf((0, codegen_1._)`${dataType} == "boolean" || ${data} === null
              || (${dataType} == "string" && ${data} && ${data} == +${data})`).assign(coerced, (0, codegen_1._)`+${data}`);
            return;
          case "integer":
            gen.elseIf((0, codegen_1._)`${dataType} === "boolean" || ${data} === null
              || (${dataType} === "string" && ${data} && ${data} == +${data} && !(${data} % 1))`).assign(coerced, (0, codegen_1._)`+${data}`);
            return;
          case "boolean":
            gen.elseIf((0, codegen_1._)`${data} === "false" || ${data} === 0 || ${data} === null`).assign(coerced, false).elseIf((0, codegen_1._)`${data} === "true" || ${data} === 1`).assign(coerced, true);
            return;
          case "null":
            gen.elseIf((0, codegen_1._)`${data} === "" || ${data} === 0 || ${data} === false`);
            gen.assign(coerced, null);
            return;
          case "array":
            gen.elseIf((0, codegen_1._)`${dataType} === "string" || ${dataType} === "number"
              || ${dataType} === "boolean" || ${data} === null`).assign(coerced, (0, codegen_1._)`[${data}]`);
        }
      }
    }
    function assignParentData({ gen, parentData, parentDataProperty }, expr) {
      gen.if((0, codegen_1._)`${parentData} !== undefined`, () => gen.assign((0, codegen_1._)`${parentData}[${parentDataProperty}]`, expr));
    }
    function checkDataType(dataType, data, strictNums, correct = DataType.Correct) {
      const EQ = correct === DataType.Correct ? codegen_1.operators.EQ : codegen_1.operators.NEQ;
      let cond;
      switch (dataType) {
        case "null":
          return (0, codegen_1._)`${data} ${EQ} null`;
        case "array":
          cond = (0, codegen_1._)`Array.isArray(${data})`;
          break;
        case "object":
          cond = (0, codegen_1._)`${data} && typeof ${data} == "object" && !Array.isArray(${data})`;
          break;
        case "integer":
          cond = numCond((0, codegen_1._)`!(${data} % 1) && !isNaN(${data})`);
          break;
        case "number":
          cond = numCond();
          break;
        default:
          return (0, codegen_1._)`typeof ${data} ${EQ} ${dataType}`;
      }
      return correct === DataType.Correct ? cond : (0, codegen_1.not)(cond);
      function numCond(_cond = codegen_1.nil) {
        return (0, codegen_1.and)((0, codegen_1._)`typeof ${data} == "number"`, _cond, strictNums ? (0, codegen_1._)`isFinite(${data})` : codegen_1.nil);
      }
    }
    exports.checkDataType = checkDataType;
    function checkDataTypes(dataTypes, data, strictNums, correct) {
      if (dataTypes.length === 1) {
        return checkDataType(dataTypes[0], data, strictNums, correct);
      }
      let cond;
      const types = (0, util_1.toHash)(dataTypes);
      if (types.array && types.object) {
        const notObj = (0, codegen_1._)`typeof ${data} != "object"`;
        cond = types.null ? notObj : (0, codegen_1._)`!${data} || ${notObj}`;
        delete types.null;
        delete types.array;
        delete types.object;
      } else {
        cond = codegen_1.nil;
      }
      if (types.number)
        delete types.integer;
      for (const t in types)
        cond = (0, codegen_1.and)(cond, checkDataType(t, data, strictNums, correct));
      return cond;
    }
    exports.checkDataTypes = checkDataTypes;
    var typeError = {
      message: ({ schema }) => `must be ${schema}`,
      params: ({ schema, schemaValue }) => typeof schema == "string" ? (0, codegen_1._)`{type: ${schema}}` : (0, codegen_1._)`{type: ${schemaValue}}`
    };
    function reportTypeError(it) {
      const cxt = getTypeErrorContext(it);
      (0, errors_1.reportError)(cxt, typeError);
    }
    exports.reportTypeError = reportTypeError;
    function getTypeErrorContext(it) {
      const { gen, data, schema } = it;
      const schemaCode = (0, util_1.schemaRefOrVal)(it, schema, "type");
      return {
        gen,
        keyword: "type",
        data,
        schema: schema.type,
        schemaCode,
        schemaValue: schemaCode,
        parentSchema: schema,
        params: {},
        it
      };
    }
  }
});

// node_modules/ajv/dist/compile/validate/defaults.js
var require_defaults = __commonJS({
  "node_modules/ajv/dist/compile/validate/defaults.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.assignDefaults = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    function assignDefaults(it, ty) {
      const { properties, items } = it.schema;
      if (ty === "object" && properties) {
        for (const key in properties) {
          assignDefault(it, key, properties[key].default);
        }
      } else if (ty === "array" && Array.isArray(items)) {
        items.forEach((sch, i) => assignDefault(it, i, sch.default));
      }
    }
    exports.assignDefaults = assignDefaults;
    function assignDefault(it, prop, defaultValue) {
      const { gen, compositeRule, data, opts } = it;
      if (defaultValue === void 0)
        return;
      const childData = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(prop)}`;
      if (compositeRule) {
        (0, util_1.checkStrictMode)(it, `default is ignored for: ${childData}`);
        return;
      }
      let condition = (0, codegen_1._)`${childData} === undefined`;
      if (opts.useDefaults === "empty") {
        condition = (0, codegen_1._)`${condition} || ${childData} === null || ${childData} === ""`;
      }
      gen.if(condition, (0, codegen_1._)`${childData} = ${(0, codegen_1.stringify)(defaultValue)}`);
    }
  }
});

// node_modules/ajv/dist/vocabularies/code.js
var require_code2 = __commonJS({
  "node_modules/ajv/dist/vocabularies/code.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateUnion = exports.validateArray = exports.usePattern = exports.callValidateCode = exports.schemaProperties = exports.allSchemaProperties = exports.noPropertyInData = exports.propertyInData = exports.isOwnProperty = exports.hasPropFunc = exports.reportMissingProp = exports.checkMissingProp = exports.checkReportMissingProp = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var names_1 = require_names();
    var util_2 = require_util();
    function checkReportMissingProp(cxt, prop) {
      const { gen, data, it } = cxt;
      gen.if(noPropertyInData(gen, data, prop, it.opts.ownProperties), () => {
        cxt.setParams({ missingProperty: (0, codegen_1._)`${prop}` }, true);
        cxt.error();
      });
    }
    exports.checkReportMissingProp = checkReportMissingProp;
    function checkMissingProp({ gen, data, it: { opts } }, properties, missing) {
      return (0, codegen_1.or)(...properties.map((prop) => (0, codegen_1.and)(noPropertyInData(gen, data, prop, opts.ownProperties), (0, codegen_1._)`${missing} = ${prop}`)));
    }
    exports.checkMissingProp = checkMissingProp;
    function reportMissingProp(cxt, missing) {
      cxt.setParams({ missingProperty: missing }, true);
      cxt.error();
    }
    exports.reportMissingProp = reportMissingProp;
    function hasPropFunc(gen) {
      return gen.scopeValue("func", {
        // eslint-disable-next-line @typescript-eslint/unbound-method
        ref: Object.prototype.hasOwnProperty,
        code: (0, codegen_1._)`Object.prototype.hasOwnProperty`
      });
    }
    exports.hasPropFunc = hasPropFunc;
    function isOwnProperty(gen, data, property) {
      return (0, codegen_1._)`${hasPropFunc(gen)}.call(${data}, ${property})`;
    }
    exports.isOwnProperty = isOwnProperty;
    function propertyInData(gen, data, property, ownProperties) {
      const cond = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(property)} !== undefined`;
      return ownProperties ? (0, codegen_1._)`${cond} && ${isOwnProperty(gen, data, property)}` : cond;
    }
    exports.propertyInData = propertyInData;
    function noPropertyInData(gen, data, property, ownProperties) {
      const cond = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(property)} === undefined`;
      return ownProperties ? (0, codegen_1.or)(cond, (0, codegen_1.not)(isOwnProperty(gen, data, property))) : cond;
    }
    exports.noPropertyInData = noPropertyInData;
    function allSchemaProperties(schemaMap) {
      return schemaMap ? Object.keys(schemaMap).filter((p) => p !== "__proto__") : [];
    }
    exports.allSchemaProperties = allSchemaProperties;
    function schemaProperties(it, schemaMap) {
      return allSchemaProperties(schemaMap).filter((p) => !(0, util_1.alwaysValidSchema)(it, schemaMap[p]));
    }
    exports.schemaProperties = schemaProperties;
    function callValidateCode({ schemaCode, data, it: { gen, topSchemaRef, schemaPath, errorPath }, it }, func, context2, passSchema) {
      const dataAndSchema = passSchema ? (0, codegen_1._)`${schemaCode}, ${data}, ${topSchemaRef}${schemaPath}` : data;
      const valCxt = [
        [names_1.default.instancePath, (0, codegen_1.strConcat)(names_1.default.instancePath, errorPath)],
        [names_1.default.parentData, it.parentData],
        [names_1.default.parentDataProperty, it.parentDataProperty],
        [names_1.default.rootData, names_1.default.rootData]
      ];
      if (it.opts.dynamicRef)
        valCxt.push([names_1.default.dynamicAnchors, names_1.default.dynamicAnchors]);
      const args = (0, codegen_1._)`${dataAndSchema}, ${gen.object(...valCxt)}`;
      return context2 !== codegen_1.nil ? (0, codegen_1._)`${func}.call(${context2}, ${args})` : (0, codegen_1._)`${func}(${args})`;
    }
    exports.callValidateCode = callValidateCode;
    var newRegExp = (0, codegen_1._)`new RegExp`;
    function usePattern({ gen, it: { opts } }, pattern) {
      const u = opts.unicodeRegExp ? "u" : "";
      const { regExp } = opts.code;
      const rx = regExp(pattern, u);
      return gen.scopeValue("pattern", {
        key: rx.toString(),
        ref: rx,
        code: (0, codegen_1._)`${regExp.code === "new RegExp" ? newRegExp : (0, util_2.useFunc)(gen, regExp)}(${pattern}, ${u})`
      });
    }
    exports.usePattern = usePattern;
    function validateArray(cxt) {
      const { gen, data, keyword, it } = cxt;
      const valid = gen.name("valid");
      if (it.allErrors) {
        const validArr = gen.let("valid", true);
        validateItems(() => gen.assign(validArr, false));
        return validArr;
      }
      gen.var(valid, true);
      validateItems(() => gen.break());
      return valid;
      function validateItems(notValid) {
        const len = gen.const("len", (0, codegen_1._)`${data}.length`);
        gen.forRange("i", 0, len, (i) => {
          cxt.subschema({
            keyword,
            dataProp: i,
            dataPropType: util_1.Type.Num
          }, valid);
          gen.if((0, codegen_1.not)(valid), notValid);
        });
      }
    }
    exports.validateArray = validateArray;
    function validateUnion(cxt) {
      const { gen, schema, keyword, it } = cxt;
      if (!Array.isArray(schema))
        throw new Error("ajv implementation error");
      const alwaysValid = schema.some((sch) => (0, util_1.alwaysValidSchema)(it, sch));
      if (alwaysValid && !it.opts.unevaluated)
        return;
      const valid = gen.let("valid", false);
      const schValid = gen.name("_valid");
      gen.block(() => schema.forEach((_sch, i) => {
        const schCxt = cxt.subschema({
          keyword,
          schemaProp: i,
          compositeRule: true
        }, schValid);
        gen.assign(valid, (0, codegen_1._)`${valid} || ${schValid}`);
        const merged2 = cxt.mergeValidEvaluated(schCxt, schValid);
        if (!merged2)
          gen.if((0, codegen_1.not)(valid));
      }));
      cxt.result(valid, () => cxt.reset(), () => cxt.error(true));
    }
    exports.validateUnion = validateUnion;
  }
});

// node_modules/ajv/dist/compile/validate/keyword.js
var require_keyword = __commonJS({
  "node_modules/ajv/dist/compile/validate/keyword.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateKeywordUsage = exports.validSchemaType = exports.funcKeywordCode = exports.macroKeywordCode = void 0;
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var code_1 = require_code2();
    var errors_1 = require_errors2();
    function macroKeywordCode(cxt, def) {
      const { gen, keyword, schema, parentSchema, it } = cxt;
      const macroSchema = def.macro.call(it.self, schema, parentSchema, it);
      const schemaRef = useKeyword(gen, keyword, macroSchema);
      if (it.opts.validateSchema !== false)
        it.self.validateSchema(macroSchema, true);
      const valid = gen.name("valid");
      cxt.subschema({
        schema: macroSchema,
        schemaPath: codegen_1.nil,
        errSchemaPath: `${it.errSchemaPath}/${keyword}`,
        topSchemaRef: schemaRef,
        compositeRule: true
      }, valid);
      cxt.pass(valid, () => cxt.error(true));
    }
    exports.macroKeywordCode = macroKeywordCode;
    function funcKeywordCode(cxt, def) {
      var _a;
      const { gen, keyword, schema, parentSchema, $data, it } = cxt;
      checkAsyncKeyword(it, def);
      const validate2 = !$data && def.compile ? def.compile.call(it.self, schema, parentSchema, it) : def.validate;
      const validateRef = useKeyword(gen, keyword, validate2);
      const valid = gen.let("valid");
      cxt.block$data(valid, validateKeyword);
      cxt.ok((_a = def.valid) !== null && _a !== void 0 ? _a : valid);
      function validateKeyword() {
        if (def.errors === false) {
          assignValid();
          if (def.modifying)
            modifyData(cxt);
          reportErrs(() => cxt.error());
        } else {
          const ruleErrs = def.async ? validateAsync() : validateSync();
          if (def.modifying)
            modifyData(cxt);
          reportErrs(() => addErrs(cxt, ruleErrs));
        }
      }
      function validateAsync() {
        const ruleErrs = gen.let("ruleErrs", null);
        gen.try(() => assignValid((0, codegen_1._)`await `), (e) => gen.assign(valid, false).if((0, codegen_1._)`${e} instanceof ${it.ValidationError}`, () => gen.assign(ruleErrs, (0, codegen_1._)`${e}.errors`), () => gen.throw(e)));
        return ruleErrs;
      }
      function validateSync() {
        const validateErrs = (0, codegen_1._)`${validateRef}.errors`;
        gen.assign(validateErrs, null);
        assignValid(codegen_1.nil);
        return validateErrs;
      }
      function assignValid(_await = def.async ? (0, codegen_1._)`await ` : codegen_1.nil) {
        const passCxt = it.opts.passContext ? names_1.default.this : names_1.default.self;
        const passSchema = !("compile" in def && !$data || def.schema === false);
        gen.assign(valid, (0, codegen_1._)`${_await}${(0, code_1.callValidateCode)(cxt, validateRef, passCxt, passSchema)}`, def.modifying);
      }
      function reportErrs(errors) {
        var _a2;
        gen.if((0, codegen_1.not)((_a2 = def.valid) !== null && _a2 !== void 0 ? _a2 : valid), errors);
      }
    }
    exports.funcKeywordCode = funcKeywordCode;
    function modifyData(cxt) {
      const { gen, data, it } = cxt;
      gen.if(it.parentData, () => gen.assign(data, (0, codegen_1._)`${it.parentData}[${it.parentDataProperty}]`));
    }
    function addErrs(cxt, errs) {
      const { gen } = cxt;
      gen.if((0, codegen_1._)`Array.isArray(${errs})`, () => {
        gen.assign(names_1.default.vErrors, (0, codegen_1._)`${names_1.default.vErrors} === null ? ${errs} : ${names_1.default.vErrors}.concat(${errs})`).assign(names_1.default.errors, (0, codegen_1._)`${names_1.default.vErrors}.length`);
        (0, errors_1.extendErrors)(cxt);
      }, () => cxt.error());
    }
    function checkAsyncKeyword({ schemaEnv }, def) {
      if (def.async && !schemaEnv.$async)
        throw new Error("async keyword in sync schema");
    }
    function useKeyword(gen, keyword, result) {
      if (result === void 0)
        throw new Error(`keyword "${keyword}" failed to compile`);
      return gen.scopeValue("keyword", typeof result == "function" ? { ref: result } : { ref: result, code: (0, codegen_1.stringify)(result) });
    }
    function validSchemaType(schema, schemaType, allowUndefined = false) {
      return !schemaType.length || schemaType.some((st) => st === "array" ? Array.isArray(schema) : st === "object" ? schema && typeof schema == "object" && !Array.isArray(schema) : typeof schema == st || allowUndefined && typeof schema == "undefined");
    }
    exports.validSchemaType = validSchemaType;
    function validateKeywordUsage({ schema, opts, self, errSchemaPath }, def, keyword) {
      if (Array.isArray(def.keyword) ? !def.keyword.includes(keyword) : def.keyword !== keyword) {
        throw new Error("ajv implementation error");
      }
      const deps = def.dependencies;
      if (deps === null || deps === void 0 ? void 0 : deps.some((kwd) => !Object.prototype.hasOwnProperty.call(schema, kwd))) {
        throw new Error(`parent schema must have dependencies of ${keyword}: ${deps.join(",")}`);
      }
      if (def.validateSchema) {
        const valid = def.validateSchema(schema[keyword]);
        if (!valid) {
          const msg = `keyword "${keyword}" value is invalid at path "${errSchemaPath}": ` + self.errorsText(def.validateSchema.errors);
          if (opts.validateSchema === "log")
            self.logger.error(msg);
          else
            throw new Error(msg);
        }
      }
    }
    exports.validateKeywordUsage = validateKeywordUsage;
  }
});

// node_modules/ajv/dist/compile/validate/subschema.js
var require_subschema = __commonJS({
  "node_modules/ajv/dist/compile/validate/subschema.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.extendSubschemaMode = exports.extendSubschemaData = exports.getSubschema = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    function getSubschema(it, { keyword, schemaProp, schema, schemaPath, errSchemaPath, topSchemaRef }) {
      if (keyword !== void 0 && schema !== void 0) {
        throw new Error('both "keyword" and "schema" passed, only one allowed');
      }
      if (keyword !== void 0) {
        const sch = it.schema[keyword];
        return schemaProp === void 0 ? {
          schema: sch,
          schemaPath: (0, codegen_1._)`${it.schemaPath}${(0, codegen_1.getProperty)(keyword)}`,
          errSchemaPath: `${it.errSchemaPath}/${keyword}`
        } : {
          schema: sch[schemaProp],
          schemaPath: (0, codegen_1._)`${it.schemaPath}${(0, codegen_1.getProperty)(keyword)}${(0, codegen_1.getProperty)(schemaProp)}`,
          errSchemaPath: `${it.errSchemaPath}/${keyword}/${(0, util_1.escapeFragment)(schemaProp)}`
        };
      }
      if (schema !== void 0) {
        if (schemaPath === void 0 || errSchemaPath === void 0 || topSchemaRef === void 0) {
          throw new Error('"schemaPath", "errSchemaPath" and "topSchemaRef" are required with "schema"');
        }
        return {
          schema,
          schemaPath,
          topSchemaRef,
          errSchemaPath
        };
      }
      throw new Error('either "keyword" or "schema" must be passed');
    }
    exports.getSubschema = getSubschema;
    function extendSubschemaData(subschema, it, { dataProp, dataPropType: dpType, data, dataTypes, propertyName }) {
      if (data !== void 0 && dataProp !== void 0) {
        throw new Error('both "data" and "dataProp" passed, only one allowed');
      }
      const { gen } = it;
      if (dataProp !== void 0) {
        const { errorPath, dataPathArr, opts } = it;
        const nextData = gen.let("data", (0, codegen_1._)`${it.data}${(0, codegen_1.getProperty)(dataProp)}`, true);
        dataContextProps(nextData);
        subschema.errorPath = (0, codegen_1.str)`${errorPath}${(0, util_1.getErrorPath)(dataProp, dpType, opts.jsPropertySyntax)}`;
        subschema.parentDataProperty = (0, codegen_1._)`${dataProp}`;
        subschema.dataPathArr = [...dataPathArr, subschema.parentDataProperty];
      }
      if (data !== void 0) {
        const nextData = data instanceof codegen_1.Name ? data : gen.let("data", data, true);
        dataContextProps(nextData);
        if (propertyName !== void 0)
          subschema.propertyName = propertyName;
      }
      if (dataTypes)
        subschema.dataTypes = dataTypes;
      function dataContextProps(_nextData) {
        subschema.data = _nextData;
        subschema.dataLevel = it.dataLevel + 1;
        subschema.dataTypes = [];
        it.definedProperties = /* @__PURE__ */ new Set();
        subschema.parentData = it.data;
        subschema.dataNames = [...it.dataNames, _nextData];
      }
    }
    exports.extendSubschemaData = extendSubschemaData;
    function extendSubschemaMode(subschema, { jtdDiscriminator, jtdMetadata, compositeRule, createErrors, allErrors }) {
      if (compositeRule !== void 0)
        subschema.compositeRule = compositeRule;
      if (createErrors !== void 0)
        subschema.createErrors = createErrors;
      if (allErrors !== void 0)
        subschema.allErrors = allErrors;
      subschema.jtdDiscriminator = jtdDiscriminator;
      subschema.jtdMetadata = jtdMetadata;
    }
    exports.extendSubschemaMode = extendSubschemaMode;
  }
});

// node_modules/fast-deep-equal/index.js
var require_fast_deep_equal = __commonJS({
  "node_modules/fast-deep-equal/index.js"(exports, module) {
    "use strict";
    module.exports = function equal(a, b) {
      if (a === b) return true;
      if (a && b && typeof a == "object" && typeof b == "object") {
        if (a.constructor !== b.constructor) return false;
        var length, i, keys;
        if (Array.isArray(a)) {
          length = a.length;
          if (length != b.length) return false;
          for (i = length; i-- !== 0; )
            if (!equal(a[i], b[i])) return false;
          return true;
        }
        if (a.constructor === RegExp) return a.source === b.source && a.flags === b.flags;
        if (a.valueOf !== Object.prototype.valueOf) return a.valueOf() === b.valueOf();
        if (a.toString !== Object.prototype.toString) return a.toString() === b.toString();
        keys = Object.keys(a);
        length = keys.length;
        if (length !== Object.keys(b).length) return false;
        for (i = length; i-- !== 0; )
          if (!Object.prototype.hasOwnProperty.call(b, keys[i])) return false;
        for (i = length; i-- !== 0; ) {
          var key = keys[i];
          if (!equal(a[key], b[key])) return false;
        }
        return true;
      }
      return a !== a && b !== b;
    };
  }
});

// node_modules/json-schema-traverse/index.js
var require_json_schema_traverse = __commonJS({
  "node_modules/json-schema-traverse/index.js"(exports, module) {
    "use strict";
    var traverse = module.exports = function(schema, opts, cb) {
      if (typeof opts == "function") {
        cb = opts;
        opts = {};
      }
      cb = opts.cb || cb;
      var pre = typeof cb == "function" ? cb : cb.pre || function() {
      };
      var post = cb.post || function() {
      };
      _traverse(opts, pre, post, schema, "", schema);
    };
    traverse.keywords = {
      additionalItems: true,
      items: true,
      contains: true,
      additionalProperties: true,
      propertyNames: true,
      not: true,
      if: true,
      then: true,
      else: true
    };
    traverse.arrayKeywords = {
      items: true,
      allOf: true,
      anyOf: true,
      oneOf: true
    };
    traverse.propsKeywords = {
      $defs: true,
      definitions: true,
      properties: true,
      patternProperties: true,
      dependencies: true
    };
    traverse.skipKeywords = {
      default: true,
      enum: true,
      const: true,
      required: true,
      maximum: true,
      minimum: true,
      exclusiveMaximum: true,
      exclusiveMinimum: true,
      multipleOf: true,
      maxLength: true,
      minLength: true,
      pattern: true,
      format: true,
      maxItems: true,
      minItems: true,
      uniqueItems: true,
      maxProperties: true,
      minProperties: true
    };
    function _traverse(opts, pre, post, schema, jsonPtr, rootSchema, parentJsonPtr, parentKeyword, parentSchema, keyIndex) {
      if (schema && typeof schema == "object" && !Array.isArray(schema)) {
        pre(schema, jsonPtr, rootSchema, parentJsonPtr, parentKeyword, parentSchema, keyIndex);
        for (var key in schema) {
          var sch = schema[key];
          if (Array.isArray(sch)) {
            if (key in traverse.arrayKeywords) {
              for (var i = 0; i < sch.length; i++)
                _traverse(opts, pre, post, sch[i], jsonPtr + "/" + key + "/" + i, rootSchema, jsonPtr, key, schema, i);
            }
          } else if (key in traverse.propsKeywords) {
            if (sch && typeof sch == "object") {
              for (var prop in sch)
                _traverse(opts, pre, post, sch[prop], jsonPtr + "/" + key + "/" + escapeJsonPtr(prop), rootSchema, jsonPtr, key, schema, prop);
            }
          } else if (key in traverse.keywords || opts.allKeys && !(key in traverse.skipKeywords)) {
            _traverse(opts, pre, post, sch, jsonPtr + "/" + key, rootSchema, jsonPtr, key, schema);
          }
        }
        post(schema, jsonPtr, rootSchema, parentJsonPtr, parentKeyword, parentSchema, keyIndex);
      }
    }
    function escapeJsonPtr(str) {
      return str.replace(/~/g, "~0").replace(/\//g, "~1");
    }
  }
});

// node_modules/ajv/dist/compile/resolve.js
var require_resolve = __commonJS({
  "node_modules/ajv/dist/compile/resolve.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getSchemaRefs = exports.resolveUrl = exports.normalizeId = exports._getFullPath = exports.getFullPath = exports.inlineRef = void 0;
    var util_1 = require_util();
    var equal = require_fast_deep_equal();
    var traverse = require_json_schema_traverse();
    var SIMPLE_INLINED = /* @__PURE__ */ new Set([
      "type",
      "format",
      "pattern",
      "maxLength",
      "minLength",
      "maxProperties",
      "minProperties",
      "maxItems",
      "minItems",
      "maximum",
      "minimum",
      "uniqueItems",
      "multipleOf",
      "required",
      "enum",
      "const"
    ]);
    function inlineRef(schema, limit = true) {
      if (typeof schema == "boolean")
        return true;
      if (limit === true)
        return !hasRef(schema);
      if (!limit)
        return false;
      return countKeys(schema) <= limit;
    }
    exports.inlineRef = inlineRef;
    var REF_KEYWORDS = /* @__PURE__ */ new Set([
      "$ref",
      "$recursiveRef",
      "$recursiveAnchor",
      "$dynamicRef",
      "$dynamicAnchor"
    ]);
    function hasRef(schema) {
      for (const key in schema) {
        if (REF_KEYWORDS.has(key))
          return true;
        const sch = schema[key];
        if (Array.isArray(sch) && sch.some(hasRef))
          return true;
        if (typeof sch == "object" && hasRef(sch))
          return true;
      }
      return false;
    }
    function countKeys(schema) {
      let count = 0;
      for (const key in schema) {
        if (key === "$ref")
          return Infinity;
        count++;
        if (SIMPLE_INLINED.has(key))
          continue;
        if (typeof schema[key] == "object") {
          (0, util_1.eachItem)(schema[key], (sch) => count += countKeys(sch));
        }
        if (count === Infinity)
          return Infinity;
      }
      return count;
    }
    function getFullPath(resolver, id = "", normalize) {
      if (normalize !== false)
        id = normalizeId(id);
      const p = resolver.parse(id);
      return _getFullPath(resolver, p);
    }
    exports.getFullPath = getFullPath;
    function _getFullPath(resolver, p) {
      const serialized = resolver.serialize(p);
      return serialized.split("#")[0] + "#";
    }
    exports._getFullPath = _getFullPath;
    var TRAILING_SLASH_HASH = /#\/?$/;
    function normalizeId(id) {
      return id ? id.replace(TRAILING_SLASH_HASH, "") : "";
    }
    exports.normalizeId = normalizeId;
    function resolveUrl(resolver, baseId, id) {
      id = normalizeId(id);
      return resolver.resolve(baseId, id);
    }
    exports.resolveUrl = resolveUrl;
    var ANCHOR = /^[a-z_][-a-z0-9._]*$/i;
    function getSchemaRefs(schema, baseId) {
      if (typeof schema == "boolean")
        return {};
      const { schemaId, uriResolver } = this.opts;
      const schId = normalizeId(schema[schemaId] || baseId);
      const baseIds = { "": schId };
      const pathPrefix = getFullPath(uriResolver, schId, false);
      const localRefs = {};
      const schemaRefs = /* @__PURE__ */ new Set();
      traverse(schema, { allKeys: true }, (sch, jsonPtr, _, parentJsonPtr) => {
        if (parentJsonPtr === void 0)
          return;
        const fullPath = pathPrefix + jsonPtr;
        let innerBaseId = baseIds[parentJsonPtr];
        if (typeof sch[schemaId] == "string")
          innerBaseId = addRef.call(this, sch[schemaId]);
        addAnchor.call(this, sch.$anchor);
        addAnchor.call(this, sch.$dynamicAnchor);
        baseIds[jsonPtr] = innerBaseId;
        function addRef(ref) {
          const _resolve = this.opts.uriResolver.resolve;
          ref = normalizeId(innerBaseId ? _resolve(innerBaseId, ref) : ref);
          if (schemaRefs.has(ref))
            throw ambiguos(ref);
          schemaRefs.add(ref);
          let schOrRef = this.refs[ref];
          if (typeof schOrRef == "string")
            schOrRef = this.refs[schOrRef];
          if (typeof schOrRef == "object") {
            checkAmbiguosRef(sch, schOrRef.schema, ref);
          } else if (ref !== normalizeId(fullPath)) {
            if (ref[0] === "#") {
              checkAmbiguosRef(sch, localRefs[ref], ref);
              localRefs[ref] = sch;
            } else {
              this.refs[ref] = fullPath;
            }
          }
          return ref;
        }
        function addAnchor(anchor) {
          if (typeof anchor == "string") {
            if (!ANCHOR.test(anchor))
              throw new Error(`invalid anchor "${anchor}"`);
            addRef.call(this, `#${anchor}`);
          }
        }
      });
      return localRefs;
      function checkAmbiguosRef(sch1, sch2, ref) {
        if (sch2 !== void 0 && !equal(sch1, sch2))
          throw ambiguos(ref);
      }
      function ambiguos(ref) {
        return new Error(`reference "${ref}" resolves to more than one schema`);
      }
    }
    exports.getSchemaRefs = getSchemaRefs;
  }
});

// node_modules/ajv/dist/compile/validate/index.js
var require_validate = __commonJS({
  "node_modules/ajv/dist/compile/validate/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getData = exports.KeywordCxt = exports.validateFunctionCode = void 0;
    var boolSchema_1 = require_boolSchema();
    var dataType_1 = require_dataType();
    var applicability_1 = require_applicability();
    var dataType_2 = require_dataType();
    var defaults_1 = require_defaults();
    var keyword_1 = require_keyword();
    var subschema_1 = require_subschema();
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var resolve_1 = require_resolve();
    var util_1 = require_util();
    var errors_1 = require_errors2();
    function validateFunctionCode(it) {
      if (isSchemaObj(it)) {
        checkKeywords(it);
        if (schemaCxtHasRules(it)) {
          topSchemaObjCode(it);
          return;
        }
      }
      validateFunction(it, () => (0, boolSchema_1.topBoolOrEmptySchema)(it));
    }
    exports.validateFunctionCode = validateFunctionCode;
    function validateFunction({ gen, validateName, schema, schemaEnv, opts }, body2) {
      if (opts.code.es5) {
        gen.func(validateName, (0, codegen_1._)`${names_1.default.data}, ${names_1.default.valCxt}`, schemaEnv.$async, () => {
          gen.code((0, codegen_1._)`"use strict"; ${funcSourceUrl(schema, opts)}`);
          destructureValCxtES5(gen, opts);
          gen.code(body2);
        });
      } else {
        gen.func(validateName, (0, codegen_1._)`${names_1.default.data}, ${destructureValCxt(opts)}`, schemaEnv.$async, () => gen.code(funcSourceUrl(schema, opts)).code(body2));
      }
    }
    function destructureValCxt(opts) {
      return (0, codegen_1._)`{${names_1.default.instancePath}="", ${names_1.default.parentData}, ${names_1.default.parentDataProperty}, ${names_1.default.rootData}=${names_1.default.data}${opts.dynamicRef ? (0, codegen_1._)`, ${names_1.default.dynamicAnchors}={}` : codegen_1.nil}}={}`;
    }
    function destructureValCxtES5(gen, opts) {
      gen.if(names_1.default.valCxt, () => {
        gen.var(names_1.default.instancePath, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.instancePath}`);
        gen.var(names_1.default.parentData, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.parentData}`);
        gen.var(names_1.default.parentDataProperty, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.parentDataProperty}`);
        gen.var(names_1.default.rootData, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.rootData}`);
        if (opts.dynamicRef)
          gen.var(names_1.default.dynamicAnchors, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.dynamicAnchors}`);
      }, () => {
        gen.var(names_1.default.instancePath, (0, codegen_1._)`""`);
        gen.var(names_1.default.parentData, (0, codegen_1._)`undefined`);
        gen.var(names_1.default.parentDataProperty, (0, codegen_1._)`undefined`);
        gen.var(names_1.default.rootData, names_1.default.data);
        if (opts.dynamicRef)
          gen.var(names_1.default.dynamicAnchors, (0, codegen_1._)`{}`);
      });
    }
    function topSchemaObjCode(it) {
      const { schema, opts, gen } = it;
      validateFunction(it, () => {
        if (opts.$comment && schema.$comment)
          commentKeyword(it);
        checkNoDefault(it);
        gen.let(names_1.default.vErrors, null);
        gen.let(names_1.default.errors, 0);
        if (opts.unevaluated)
          resetEvaluated(it);
        typeAndKeywords(it);
        returnResults(it);
      });
      return;
    }
    function resetEvaluated(it) {
      const { gen, validateName } = it;
      it.evaluated = gen.const("evaluated", (0, codegen_1._)`${validateName}.evaluated`);
      gen.if((0, codegen_1._)`${it.evaluated}.dynamicProps`, () => gen.assign((0, codegen_1._)`${it.evaluated}.props`, (0, codegen_1._)`undefined`));
      gen.if((0, codegen_1._)`${it.evaluated}.dynamicItems`, () => gen.assign((0, codegen_1._)`${it.evaluated}.items`, (0, codegen_1._)`undefined`));
    }
    function funcSourceUrl(schema, opts) {
      const schId = typeof schema == "object" && schema[opts.schemaId];
      return schId && (opts.code.source || opts.code.process) ? (0, codegen_1._)`/*# sourceURL=${schId} */` : codegen_1.nil;
    }
    function subschemaCode(it, valid) {
      if (isSchemaObj(it)) {
        checkKeywords(it);
        if (schemaCxtHasRules(it)) {
          subSchemaObjCode(it, valid);
          return;
        }
      }
      (0, boolSchema_1.boolOrEmptySchema)(it, valid);
    }
    function schemaCxtHasRules({ schema, self }) {
      if (typeof schema == "boolean")
        return !schema;
      for (const key in schema)
        if (self.RULES.all[key])
          return true;
      return false;
    }
    function isSchemaObj(it) {
      return typeof it.schema != "boolean";
    }
    function subSchemaObjCode(it, valid) {
      const { schema, gen, opts } = it;
      if (opts.$comment && schema.$comment)
        commentKeyword(it);
      updateContext(it);
      checkAsyncSchema(it);
      const errsCount = gen.const("_errs", names_1.default.errors);
      typeAndKeywords(it, errsCount);
      gen.var(valid, (0, codegen_1._)`${errsCount} === ${names_1.default.errors}`);
    }
    function checkKeywords(it) {
      (0, util_1.checkUnknownRules)(it);
      checkRefsAndKeywords(it);
    }
    function typeAndKeywords(it, errsCount) {
      if (it.opts.jtd)
        return schemaKeywords(it, [], false, errsCount);
      const types = (0, dataType_1.getSchemaTypes)(it.schema);
      const checkedTypes = (0, dataType_1.coerceAndCheckDataType)(it, types);
      schemaKeywords(it, types, !checkedTypes, errsCount);
    }
    function checkRefsAndKeywords(it) {
      const { schema, errSchemaPath, opts, self } = it;
      if (schema.$ref && opts.ignoreKeywordsWithRef && (0, util_1.schemaHasRulesButRef)(schema, self.RULES)) {
        self.logger.warn(`$ref: keywords ignored in schema at path "${errSchemaPath}"`);
      }
    }
    function checkNoDefault(it) {
      const { schema, opts } = it;
      if (schema.default !== void 0 && opts.useDefaults && opts.strictSchema) {
        (0, util_1.checkStrictMode)(it, "default is ignored in the schema root");
      }
    }
    function updateContext(it) {
      const schId = it.schema[it.opts.schemaId];
      if (schId)
        it.baseId = (0, resolve_1.resolveUrl)(it.opts.uriResolver, it.baseId, schId);
    }
    function checkAsyncSchema(it) {
      if (it.schema.$async && !it.schemaEnv.$async)
        throw new Error("async schema in sync schema");
    }
    function commentKeyword({ gen, schemaEnv, schema, errSchemaPath, opts }) {
      const msg = schema.$comment;
      if (opts.$comment === true) {
        gen.code((0, codegen_1._)`${names_1.default.self}.logger.log(${msg})`);
      } else if (typeof opts.$comment == "function") {
        const schemaPath = (0, codegen_1.str)`${errSchemaPath}/$comment`;
        const rootName = gen.scopeValue("root", { ref: schemaEnv.root });
        gen.code((0, codegen_1._)`${names_1.default.self}.opts.$comment(${msg}, ${schemaPath}, ${rootName}.schema)`);
      }
    }
    function returnResults(it) {
      const { gen, schemaEnv, validateName, ValidationError, opts } = it;
      if (schemaEnv.$async) {
        gen.if((0, codegen_1._)`${names_1.default.errors} === 0`, () => gen.return(names_1.default.data), () => gen.throw((0, codegen_1._)`new ${ValidationError}(${names_1.default.vErrors})`));
      } else {
        gen.assign((0, codegen_1._)`${validateName}.errors`, names_1.default.vErrors);
        if (opts.unevaluated)
          assignEvaluated(it);
        gen.return((0, codegen_1._)`${names_1.default.errors} === 0`);
      }
    }
    function assignEvaluated({ gen, evaluated, props, items }) {
      if (props instanceof codegen_1.Name)
        gen.assign((0, codegen_1._)`${evaluated}.props`, props);
      if (items instanceof codegen_1.Name)
        gen.assign((0, codegen_1._)`${evaluated}.items`, items);
    }
    function schemaKeywords(it, types, typeErrors, errsCount) {
      const { gen, schema, data, allErrors, opts, self } = it;
      const { RULES } = self;
      if (schema.$ref && (opts.ignoreKeywordsWithRef || !(0, util_1.schemaHasRulesButRef)(schema, RULES))) {
        gen.block(() => keywordCode(it, "$ref", RULES.all.$ref.definition));
        return;
      }
      if (!opts.jtd)
        checkStrictTypes(it, types);
      gen.block(() => {
        for (const group of RULES.rules)
          groupKeywords(group);
        groupKeywords(RULES.post);
      });
      function groupKeywords(group) {
        if (!(0, applicability_1.shouldUseGroup)(schema, group))
          return;
        if (group.type) {
          gen.if((0, dataType_2.checkDataType)(group.type, data, opts.strictNumbers));
          iterateKeywords(it, group);
          if (types.length === 1 && types[0] === group.type && typeErrors) {
            gen.else();
            (0, dataType_2.reportTypeError)(it);
          }
          gen.endIf();
        } else {
          iterateKeywords(it, group);
        }
        if (!allErrors)
          gen.if((0, codegen_1._)`${names_1.default.errors} === ${errsCount || 0}`);
      }
    }
    function iterateKeywords(it, group) {
      const { gen, schema, opts: { useDefaults } } = it;
      if (useDefaults)
        (0, defaults_1.assignDefaults)(it, group.type);
      gen.block(() => {
        for (const rule of group.rules) {
          if ((0, applicability_1.shouldUseRule)(schema, rule)) {
            keywordCode(it, rule.keyword, rule.definition, group.type);
          }
        }
      });
    }
    function checkStrictTypes(it, types) {
      if (it.schemaEnv.meta || !it.opts.strictTypes)
        return;
      checkContextTypes(it, types);
      if (!it.opts.allowUnionTypes)
        checkMultipleTypes(it, types);
      checkKeywordTypes(it, it.dataTypes);
    }
    function checkContextTypes(it, types) {
      if (!types.length)
        return;
      if (!it.dataTypes.length) {
        it.dataTypes = types;
        return;
      }
      types.forEach((t) => {
        if (!includesType(it.dataTypes, t)) {
          strictTypesError(it, `type "${t}" not allowed by context "${it.dataTypes.join(",")}"`);
        }
      });
      narrowSchemaTypes(it, types);
    }
    function checkMultipleTypes(it, ts) {
      if (ts.length > 1 && !(ts.length === 2 && ts.includes("null"))) {
        strictTypesError(it, "use allowUnionTypes to allow union type keyword");
      }
    }
    function checkKeywordTypes(it, ts) {
      const rules2 = it.self.RULES.all;
      for (const keyword in rules2) {
        const rule = rules2[keyword];
        if (typeof rule == "object" && (0, applicability_1.shouldUseRule)(it.schema, rule)) {
          const { type } = rule.definition;
          if (type.length && !type.some((t) => hasApplicableType(ts, t))) {
            strictTypesError(it, `missing type "${type.join(",")}" for keyword "${keyword}"`);
          }
        }
      }
    }
    function hasApplicableType(schTs, kwdT) {
      return schTs.includes(kwdT) || kwdT === "number" && schTs.includes("integer");
    }
    function includesType(ts, t) {
      return ts.includes(t) || t === "integer" && ts.includes("number");
    }
    function narrowSchemaTypes(it, withTypes) {
      const ts = [];
      for (const t of it.dataTypes) {
        if (includesType(withTypes, t))
          ts.push(t);
        else if (withTypes.includes("integer") && t === "number")
          ts.push("integer");
      }
      it.dataTypes = ts;
    }
    function strictTypesError(it, msg) {
      const schemaPath = it.schemaEnv.baseId + it.errSchemaPath;
      msg += ` at "${schemaPath}" (strictTypes)`;
      (0, util_1.checkStrictMode)(it, msg, it.opts.strictTypes);
    }
    var KeywordCxt = class {
      constructor(it, def, keyword) {
        (0, keyword_1.validateKeywordUsage)(it, def, keyword);
        this.gen = it.gen;
        this.allErrors = it.allErrors;
        this.keyword = keyword;
        this.data = it.data;
        this.schema = it.schema[keyword];
        this.$data = def.$data && it.opts.$data && this.schema && this.schema.$data;
        this.schemaValue = (0, util_1.schemaRefOrVal)(it, this.schema, keyword, this.$data);
        this.schemaType = def.schemaType;
        this.parentSchema = it.schema;
        this.params = {};
        this.it = it;
        this.def = def;
        if (this.$data) {
          this.schemaCode = it.gen.const("vSchema", getData(this.$data, it));
        } else {
          this.schemaCode = this.schemaValue;
          if (!(0, keyword_1.validSchemaType)(this.schema, def.schemaType, def.allowUndefined)) {
            throw new Error(`${keyword} value must be ${JSON.stringify(def.schemaType)}`);
          }
        }
        if ("code" in def ? def.trackErrors : def.errors !== false) {
          this.errsCount = it.gen.const("_errs", names_1.default.errors);
        }
      }
      result(condition, successAction, failAction) {
        this.failResult((0, codegen_1.not)(condition), successAction, failAction);
      }
      failResult(condition, successAction, failAction) {
        this.gen.if(condition);
        if (failAction)
          failAction();
        else
          this.error();
        if (successAction) {
          this.gen.else();
          successAction();
          if (this.allErrors)
            this.gen.endIf();
        } else {
          if (this.allErrors)
            this.gen.endIf();
          else
            this.gen.else();
        }
      }
      pass(condition, failAction) {
        this.failResult((0, codegen_1.not)(condition), void 0, failAction);
      }
      fail(condition) {
        if (condition === void 0) {
          this.error();
          if (!this.allErrors)
            this.gen.if(false);
          return;
        }
        this.gen.if(condition);
        this.error();
        if (this.allErrors)
          this.gen.endIf();
        else
          this.gen.else();
      }
      fail$data(condition) {
        if (!this.$data)
          return this.fail(condition);
        const { schemaCode } = this;
        this.fail((0, codegen_1._)`${schemaCode} !== undefined && (${(0, codegen_1.or)(this.invalid$data(), condition)})`);
      }
      error(append2, errorParams, errorPaths) {
        if (errorParams) {
          this.setParams(errorParams);
          this._error(append2, errorPaths);
          this.setParams({});
          return;
        }
        this._error(append2, errorPaths);
      }
      _error(append2, errorPaths) {
        ;
        (append2 ? errors_1.reportExtraError : errors_1.reportError)(this, this.def.error, errorPaths);
      }
      $dataError() {
        (0, errors_1.reportError)(this, this.def.$dataError || errors_1.keyword$DataError);
      }
      reset() {
        if (this.errsCount === void 0)
          throw new Error('add "trackErrors" to keyword definition');
        (0, errors_1.resetErrorsCount)(this.gen, this.errsCount);
      }
      ok(cond) {
        if (!this.allErrors)
          this.gen.if(cond);
      }
      setParams(obj, assign) {
        if (assign)
          Object.assign(this.params, obj);
        else
          this.params = obj;
      }
      block$data(valid, codeBlock, $dataValid = codegen_1.nil) {
        this.gen.block(() => {
          this.check$data(valid, $dataValid);
          codeBlock();
        });
      }
      check$data(valid = codegen_1.nil, $dataValid = codegen_1.nil) {
        if (!this.$data)
          return;
        const { gen, schemaCode, schemaType, def } = this;
        gen.if((0, codegen_1.or)((0, codegen_1._)`${schemaCode} === undefined`, $dataValid));
        if (valid !== codegen_1.nil)
          gen.assign(valid, true);
        if (schemaType.length || def.validateSchema) {
          gen.elseIf(this.invalid$data());
          this.$dataError();
          if (valid !== codegen_1.nil)
            gen.assign(valid, false);
        }
        gen.else();
      }
      invalid$data() {
        const { gen, schemaCode, schemaType, def, it } = this;
        return (0, codegen_1.or)(wrong$DataType(), invalid$DataSchema());
        function wrong$DataType() {
          if (schemaType.length) {
            if (!(schemaCode instanceof codegen_1.Name))
              throw new Error("ajv implementation error");
            const st = Array.isArray(schemaType) ? schemaType : [schemaType];
            return (0, codegen_1._)`${(0, dataType_2.checkDataTypes)(st, schemaCode, it.opts.strictNumbers, dataType_2.DataType.Wrong)}`;
          }
          return codegen_1.nil;
        }
        function invalid$DataSchema() {
          if (def.validateSchema) {
            const validateSchemaRef = gen.scopeValue("validate$data", { ref: def.validateSchema });
            return (0, codegen_1._)`!${validateSchemaRef}(${schemaCode})`;
          }
          return codegen_1.nil;
        }
      }
      subschema(appl, valid) {
        const subschema = (0, subschema_1.getSubschema)(this.it, appl);
        (0, subschema_1.extendSubschemaData)(subschema, this.it, appl);
        (0, subschema_1.extendSubschemaMode)(subschema, appl);
        const nextContext = { ...this.it, ...subschema, items: void 0, props: void 0 };
        subschemaCode(nextContext, valid);
        return nextContext;
      }
      mergeEvaluated(schemaCxt, toName) {
        const { it, gen } = this;
        if (!it.opts.unevaluated)
          return;
        if (it.props !== true && schemaCxt.props !== void 0) {
          it.props = util_1.mergeEvaluated.props(gen, schemaCxt.props, it.props, toName);
        }
        if (it.items !== true && schemaCxt.items !== void 0) {
          it.items = util_1.mergeEvaluated.items(gen, schemaCxt.items, it.items, toName);
        }
      }
      mergeValidEvaluated(schemaCxt, valid) {
        const { it, gen } = this;
        if (it.opts.unevaluated && (it.props !== true || it.items !== true)) {
          gen.if(valid, () => this.mergeEvaluated(schemaCxt, codegen_1.Name));
          return true;
        }
      }
    };
    exports.KeywordCxt = KeywordCxt;
    function keywordCode(it, keyword, def, ruleType) {
      const cxt = new KeywordCxt(it, def, keyword);
      if ("code" in def) {
        def.code(cxt, ruleType);
      } else if (cxt.$data && def.validate) {
        (0, keyword_1.funcKeywordCode)(cxt, def);
      } else if ("macro" in def) {
        (0, keyword_1.macroKeywordCode)(cxt, def);
      } else if (def.compile || def.validate) {
        (0, keyword_1.funcKeywordCode)(cxt, def);
      }
    }
    var JSON_POINTER = /^\/(?:[^~]|~0|~1)*$/;
    var RELATIVE_JSON_POINTER = /^([0-9]+)(#|\/(?:[^~]|~0|~1)*)?$/;
    function getData($data, { dataLevel, dataNames, dataPathArr }) {
      let jsonPointer;
      let data;
      if ($data === "")
        return names_1.default.rootData;
      if ($data[0] === "/") {
        if (!JSON_POINTER.test($data))
          throw new Error(`Invalid JSON-pointer: ${$data}`);
        jsonPointer = $data;
        data = names_1.default.rootData;
      } else {
        const matches = RELATIVE_JSON_POINTER.exec($data);
        if (!matches)
          throw new Error(`Invalid JSON-pointer: ${$data}`);
        const up = +matches[1];
        jsonPointer = matches[2];
        if (jsonPointer === "#") {
          if (up >= dataLevel)
            throw new Error(errorMsg("property/index", up));
          return dataPathArr[dataLevel - up];
        }
        if (up > dataLevel)
          throw new Error(errorMsg("data", up));
        data = dataNames[dataLevel - up];
        if (!jsonPointer)
          return data;
      }
      let expr = data;
      const segments2 = jsonPointer.split("/");
      for (const segment of segments2) {
        if (segment) {
          data = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)((0, util_1.unescapeJsonPointer)(segment))}`;
          expr = (0, codegen_1._)`${expr} && ${data}`;
        }
      }
      return expr;
      function errorMsg(pointerType, up) {
        return `Cannot access ${pointerType} ${up} levels up, current level is ${dataLevel}`;
      }
    }
    exports.getData = getData;
  }
});

// node_modules/ajv/dist/runtime/validation_error.js
var require_validation_error = __commonJS({
  "node_modules/ajv/dist/runtime/validation_error.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var ValidationError = class extends Error {
      constructor(errors) {
        super("validation failed");
        this.errors = errors;
        this.ajv = this.validation = true;
      }
    };
    exports.default = ValidationError;
  }
});

// node_modules/ajv/dist/compile/ref_error.js
var require_ref_error = __commonJS({
  "node_modules/ajv/dist/compile/ref_error.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var resolve_1 = require_resolve();
    var MissingRefError = class extends Error {
      constructor(resolver, baseId, ref, msg) {
        super(msg || `can't resolve reference ${ref} from id ${baseId}`);
        this.missingRef = (0, resolve_1.resolveUrl)(resolver, baseId, ref);
        this.missingSchema = (0, resolve_1.normalizeId)((0, resolve_1.getFullPath)(resolver, this.missingRef));
      }
    };
    exports.default = MissingRefError;
  }
});

// node_modules/ajv/dist/compile/index.js
var require_compile = __commonJS({
  "node_modules/ajv/dist/compile/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.resolveSchema = exports.getCompilingSchema = exports.resolveRef = exports.compileSchema = exports.SchemaEnv = void 0;
    var codegen_1 = require_codegen();
    var validation_error_1 = require_validation_error();
    var names_1 = require_names();
    var resolve_1 = require_resolve();
    var util_1 = require_util();
    var validate_1 = require_validate();
    var SchemaEnv = class {
      constructor(env) {
        var _a;
        this.refs = {};
        this.dynamicAnchors = {};
        let schema;
        if (typeof env.schema == "object")
          schema = env.schema;
        this.schema = env.schema;
        this.schemaId = env.schemaId;
        this.root = env.root || this;
        this.baseId = (_a = env.baseId) !== null && _a !== void 0 ? _a : (0, resolve_1.normalizeId)(schema === null || schema === void 0 ? void 0 : schema[env.schemaId || "$id"]);
        this.schemaPath = env.schemaPath;
        this.localRefs = env.localRefs;
        this.meta = env.meta;
        this.$async = schema === null || schema === void 0 ? void 0 : schema.$async;
        this.refs = {};
      }
    };
    exports.SchemaEnv = SchemaEnv;
    function compileSchema(sch) {
      const _sch = getCompilingSchema.call(this, sch);
      if (_sch)
        return _sch;
      const rootId = (0, resolve_1.getFullPath)(this.opts.uriResolver, sch.root.baseId);
      const { es5, lines: lines2 } = this.opts.code;
      const { ownProperties } = this.opts;
      const gen = new codegen_1.CodeGen(this.scope, { es5, lines: lines2, ownProperties });
      let _ValidationError;
      if (sch.$async) {
        _ValidationError = gen.scopeValue("Error", {
          ref: validation_error_1.default,
          code: (0, codegen_1._)`require("ajv/dist/runtime/validation_error").default`
        });
      }
      const validateName = gen.scopeName("validate");
      sch.validateName = validateName;
      const schemaCxt = {
        gen,
        allErrors: this.opts.allErrors,
        data: names_1.default.data,
        parentData: names_1.default.parentData,
        parentDataProperty: names_1.default.parentDataProperty,
        dataNames: [names_1.default.data],
        dataPathArr: [codegen_1.nil],
        // TODO can its length be used as dataLevel if nil is removed?
        dataLevel: 0,
        dataTypes: [],
        definedProperties: /* @__PURE__ */ new Set(),
        topSchemaRef: gen.scopeValue("schema", this.opts.code.source === true ? { ref: sch.schema, code: (0, codegen_1.stringify)(sch.schema) } : { ref: sch.schema }),
        validateName,
        ValidationError: _ValidationError,
        schema: sch.schema,
        schemaEnv: sch,
        rootId,
        baseId: sch.baseId || rootId,
        schemaPath: codegen_1.nil,
        errSchemaPath: sch.schemaPath || (this.opts.jtd ? "" : "#"),
        errorPath: (0, codegen_1._)`""`,
        opts: this.opts,
        self: this
      };
      let sourceCode;
      try {
        this._compilations.add(sch);
        (0, validate_1.validateFunctionCode)(schemaCxt);
        gen.optimize(this.opts.code.optimize);
        const validateCode = gen.toString();
        sourceCode = `${gen.scopeRefs(names_1.default.scope)}return ${validateCode}`;
        if (this.opts.code.process)
          sourceCode = this.opts.code.process(sourceCode, sch);
        const makeValidate = new Function(`${names_1.default.self}`, `${names_1.default.scope}`, sourceCode);
        const validate2 = makeValidate(this, this.scope.get());
        this.scope.value(validateName, { ref: validate2 });
        validate2.errors = null;
        validate2.schema = sch.schema;
        validate2.schemaEnv = sch;
        if (sch.$async)
          validate2.$async = true;
        if (this.opts.code.source === true) {
          validate2.source = { validateName, validateCode, scopeValues: gen._values };
        }
        if (this.opts.unevaluated) {
          const { props, items } = schemaCxt;
          validate2.evaluated = {
            props: props instanceof codegen_1.Name ? void 0 : props,
            items: items instanceof codegen_1.Name ? void 0 : items,
            dynamicProps: props instanceof codegen_1.Name,
            dynamicItems: items instanceof codegen_1.Name
          };
          if (validate2.source)
            validate2.source.evaluated = (0, codegen_1.stringify)(validate2.evaluated);
        }
        sch.validate = validate2;
        return sch;
      } catch (e) {
        delete sch.validate;
        delete sch.validateName;
        if (sourceCode)
          this.logger.error("Error compiling schema, function code:", sourceCode);
        throw e;
      } finally {
        this._compilations.delete(sch);
      }
    }
    exports.compileSchema = compileSchema;
    function resolveRef(root5, baseId, ref) {
      var _a;
      ref = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, ref);
      const schOrFunc = root5.refs[ref];
      if (schOrFunc)
        return schOrFunc;
      let _sch = resolve4.call(this, root5, ref);
      if (_sch === void 0) {
        const schema = (_a = root5.localRefs) === null || _a === void 0 ? void 0 : _a[ref];
        const { schemaId } = this.opts;
        if (schema)
          _sch = new SchemaEnv({ schema, schemaId, root: root5, baseId });
      }
      if (_sch === void 0)
        return;
      return root5.refs[ref] = inlineOrCompile.call(this, _sch);
    }
    exports.resolveRef = resolveRef;
    function inlineOrCompile(sch) {
      if ((0, resolve_1.inlineRef)(sch.schema, this.opts.inlineRefs))
        return sch.schema;
      return sch.validate ? sch : compileSchema.call(this, sch);
    }
    function getCompilingSchema(schEnv) {
      for (const sch of this._compilations) {
        if (sameSchemaEnv(sch, schEnv))
          return sch;
      }
    }
    exports.getCompilingSchema = getCompilingSchema;
    function sameSchemaEnv(s1, s2) {
      return s1.schema === s2.schema && s1.root === s2.root && s1.baseId === s2.baseId;
    }
    function resolve4(root5, ref) {
      let sch;
      while (typeof (sch = this.refs[ref]) == "string")
        ref = sch;
      return sch || this.schemas[ref] || resolveSchema.call(this, root5, ref);
    }
    function resolveSchema(root5, ref) {
      const p = this.opts.uriResolver.parse(ref);
      const refPath = (0, resolve_1._getFullPath)(this.opts.uriResolver, p);
      let baseId = (0, resolve_1.getFullPath)(this.opts.uriResolver, root5.baseId, void 0);
      if (Object.keys(root5.schema).length > 0 && refPath === baseId) {
        return getJsonPointer.call(this, p, root5);
      }
      const id = (0, resolve_1.normalizeId)(refPath);
      const schOrRef = this.refs[id] || this.schemas[id];
      if (typeof schOrRef == "string") {
        const sch = resolveSchema.call(this, root5, schOrRef);
        if (typeof (sch === null || sch === void 0 ? void 0 : sch.schema) !== "object")
          return;
        return getJsonPointer.call(this, p, sch);
      }
      if (typeof (schOrRef === null || schOrRef === void 0 ? void 0 : schOrRef.schema) !== "object")
        return;
      if (!schOrRef.validate)
        compileSchema.call(this, schOrRef);
      if (id === (0, resolve_1.normalizeId)(ref)) {
        const { schema } = schOrRef;
        const { schemaId } = this.opts;
        const schId = schema[schemaId];
        if (schId)
          baseId = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, schId);
        return new SchemaEnv({ schema, schemaId, root: root5, baseId });
      }
      return getJsonPointer.call(this, p, schOrRef);
    }
    exports.resolveSchema = resolveSchema;
    var PREVENT_SCOPE_CHANGE = /* @__PURE__ */ new Set([
      "properties",
      "patternProperties",
      "enum",
      "dependencies",
      "definitions"
    ]);
    function getJsonPointer(parsedRef, { baseId, schema, root: root5 }) {
      var _a;
      if (((_a = parsedRef.fragment) === null || _a === void 0 ? void 0 : _a[0]) !== "/")
        return;
      for (const part of parsedRef.fragment.slice(1).split("/")) {
        if (typeof schema === "boolean")
          return;
        const partSchema = schema[(0, util_1.unescapeFragment)(part)];
        if (partSchema === void 0)
          return;
        schema = partSchema;
        const schId = typeof schema === "object" && schema[this.opts.schemaId];
        if (!PREVENT_SCOPE_CHANGE.has(part) && schId) {
          baseId = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, schId);
        }
      }
      let env;
      if (typeof schema != "boolean" && schema.$ref && !(0, util_1.schemaHasRulesButRef)(schema, this.RULES)) {
        const $ref = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, schema.$ref);
        env = resolveSchema.call(this, root5, $ref);
      }
      const { schemaId } = this.opts;
      env = env || new SchemaEnv({ schema, schemaId, root: root5, baseId });
      if (env.schema !== env.root.schema)
        return env;
      return void 0;
    }
  }
});

// node_modules/ajv/dist/refs/data.json
var require_data = __commonJS({
  "node_modules/ajv/dist/refs/data.json"(exports, module) {
    module.exports = {
      $id: "https://raw.githubusercontent.com/ajv-validator/ajv/master/lib/refs/data.json#",
      description: "Meta-schema for $data reference (JSON AnySchema extension proposal)",
      type: "object",
      required: ["$data"],
      properties: {
        $data: {
          type: "string",
          anyOf: [{ format: "relative-json-pointer" }, { format: "json-pointer" }]
        }
      },
      additionalProperties: false
    };
  }
});

// node_modules/fast-uri/lib/utils.js
var require_utils = __commonJS({
  "node_modules/fast-uri/lib/utils.js"(exports, module) {
    "use strict";
    var isUUID = RegExp.prototype.test.bind(/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/iu);
    var isIPv4 = RegExp.prototype.test.bind(/^(?:(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]\d|\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]\d|\d)$/u);
    var isPort = RegExp.prototype.test.bind(/^\d*$/u);
    var isHexPair = RegExp.prototype.test.bind(/^[\da-f]{2}$/iu);
    var isUnreserved = RegExp.prototype.test.bind(/^[\da-z\-._~]$/iu);
    var isPathCharacter = RegExp.prototype.test.bind(/^[A-Za-z0-9\-._~!$&'()*+,;=:@/]$/u);
    var isQueryFragmentCharacter = RegExp.prototype.test.bind(/^[A-Za-z0-9\-._~!$&'()*+,;=:@/?]$/u);
    var isUserinfoCharacter = RegExp.prototype.test.bind(/^[A-Za-z0-9\-._~!$&'()*+,;=:]$/u);
    var BYTE_HEX = new Array(256);
    {
      const HEX_DIGITS = "0123456789ABCDEF";
      for (let i = 0; i < 256; i++) {
        BYTE_HEX[i] = "%" + HEX_DIGITS[i >> 4] + HEX_DIGITS[i & 15];
      }
    }
    function percentEncodeNonAscii(cp) {
      if (cp < 2048) {
        return BYTE_HEX[192 | cp >> 6] + BYTE_HEX[128 | cp & 63];
      }
      if (cp < 65536) {
        return BYTE_HEX[224 | cp >> 12] + BYTE_HEX[128 | cp >> 6 & 63] + BYTE_HEX[128 | cp & 63];
      }
      return BYTE_HEX[240 | cp >> 18] + BYTE_HEX[128 | cp >> 12 & 63] + BYTE_HEX[128 | cp >> 6 & 63] + BYTE_HEX[128 | cp & 63];
    }
    function stringArrayToHexStripped(input) {
      let acc = "";
      let code2 = 0;
      let i = 0;
      for (i = 0; i < input.length; i++) {
        code2 = input[i].charCodeAt(0);
        if (code2 === 48) {
          continue;
        }
        if (!(code2 >= 48 && code2 <= 57 || code2 >= 65 && code2 <= 70 || code2 >= 97 && code2 <= 102)) {
          return "";
        }
        acc += input[i];
        break;
      }
      for (i += 1; i < input.length; i++) {
        code2 = input[i].charCodeAt(0);
        if (!(code2 >= 48 && code2 <= 57 || code2 >= 65 && code2 <= 70 || code2 >= 97 && code2 <= 102)) {
          return "";
        }
        acc += input[i];
      }
      return acc;
    }
    var isHextet = RegExp.prototype.test.bind(/^[\dA-Fa-f]{1,4}$/);
    var isIPvFuture = RegExp.prototype.test.bind(/^[vV][\dA-Fa-f]+\.[A-Za-z\d\-._~!$&'()*+,;=:]+$/);
    var isZoneCharacter = RegExp.prototype.test.bind(/^[A-Za-z\d\-._~]$/);
    var nonSimpleDomain = RegExp.prototype.test.bind(/[^!"$&'()*+,\-.;=_`a-z{}~]/u);
    function isZoneIdentifier(zone) {
      if (zone.length === 0) return false;
      for (let i = 0; i < zone.length; i++) {
        if (isZoneCharacter(zone[i])) continue;
        if (zone[i] === "%" && i + 2 < zone.length && isHexPair(zone.slice(i + 1, i + 3))) {
          i += 2;
          continue;
        }
        return false;
      }
      return true;
    }
    function compressIPv6ZeroRun(hextets) {
      let bestStart = -1;
      let bestLength = 0;
      let runStart = -1;
      let runLength = 0;
      for (let i = 0; i < hextets.length; i++) {
        if (hextets[i] === "0") {
          if (runStart === -1) runStart = i;
          runLength++;
          if (runLength > bestLength) {
            bestLength = runLength;
            bestStart = runStart;
          }
        } else {
          runStart = -1;
          runLength = 0;
        }
      }
      if (bestLength < 2) return hextets.join(":");
      const head = hextets.slice(0, bestStart).join(":");
      const tail2 = hextets.slice(bestStart + bestLength).join(":");
      return head + "::" + tail2;
    }
    function normalizeIPv6Address(input) {
      const compression = input.indexOf("::");
      if (compression !== -1 && input.indexOf("::", compression + 1) !== -1) return void 0;
      const left2 = compression === -1 ? input.split(":") : input.slice(0, compression).split(":");
      const right = compression === -1 ? [] : input.slice(compression + 2).split(":");
      if (compression !== -1) {
        if (left2.length === 1 && left2[0] === "") left2.length = 0;
        if (right.length === 1 && right[0] === "") right.length = 0;
      }
      const parts = left2.concat(right);
      let hextetCount = 0;
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        if (part === "") return void 0;
        if (part.indexOf(".") !== -1) {
          if (i !== parts.length - 1 || compression !== -1 && right.length === 0 || !isIPv4(part)) return void 0;
          hextetCount += 2;
          continue;
        }
        if (!isHextet(part)) return void 0;
        parts[i] = parseInt(part, 16).toString(16);
        hextetCount++;
      }
      if (compression === -1) {
        if (hextetCount !== 8) return void 0;
        return compressIPv6ZeroRun(parts);
      }
      if (hextetCount >= 8) return void 0;
      const expanded = parts.slice(0, left2.length);
      for (let i = hextetCount; i < 8; i++) expanded.push("0");
      for (let i = left2.length; i < parts.length; i++) expanded.push(parts[i]);
      return compressIPv6ZeroRun(expanded);
    }
    function normalizeIPv6(host) {
      const bracketed = host[0] === "[" && host[host.length - 1] === "]";
      const hasBracket = host[0] === "[" || host[host.length - 1] === "]";
      if (hasBracket && !bracketed) return { host, isIPV6: false, error: true };
      let input = bracketed ? host.slice(1, -1) : host;
      if (bracketed && isIPvFuture(input)) {
        input = input.toLowerCase();
        return { host: `[${input}]`, escapedHost: input, isIPV6: false, isIPVFuture: true };
      }
      if (findToken(input, ":") < 2) {
        return { host, isIPV6: false, error: bracketed };
      }
      let zoneIdentifier = "";
      const zoneSeparator = input.indexOf("%");
      if (zoneSeparator !== -1) {
        const separatorLength = input.slice(zoneSeparator, zoneSeparator + 3).toLowerCase() === "%25" ? 3 : 1;
        zoneIdentifier = input.slice(zoneSeparator + separatorLength);
        if (!isZoneIdentifier(zoneIdentifier)) return { host, isIPV6: false, error: true };
        input = input.slice(0, zoneSeparator);
      }
      const address = normalizeIPv6Address(input);
      if (address === void 0) return { host, isIPV6: false, error: true };
      return {
        host: address + (zoneIdentifier ? "%" + zoneIdentifier : ""),
        escapedHost: address + (zoneIdentifier ? "%25" + zoneIdentifier : ""),
        isIPV6: true
      };
    }
    function findToken(str, token) {
      let ind = 0;
      for (let i = 0; i < str.length; i++) {
        if (str[i] === token) ind++;
      }
      return ind;
    }
    function removeDotSegments(path) {
      let input = path;
      const output = [];
      let nextSlash = -1;
      let len = 0;
      while (len = input.length) {
        if (len === 1) {
          if (input === ".") {
            break;
          } else if (input === "/") {
            output.push("/");
            break;
          } else {
            output.push(input);
            break;
          }
        } else if (len === 2) {
          if (input[0] === ".") {
            if (input[1] === ".") {
              break;
            } else if (input[1] === "/") {
              input = input.slice(2);
              continue;
            }
          } else if (input[0] === "/") {
            if (input[1] === "." || input[1] === "/") {
              output.push("/");
              break;
            }
          }
        } else if (len === 3) {
          if (input === "/..") {
            if (output.length !== 0) {
              output.pop();
            }
            output.push("/");
            break;
          }
        }
        if (input[0] === ".") {
          if (input[1] === ".") {
            if (input[2] === "/") {
              input = input.slice(3);
              continue;
            }
          } else if (input[1] === "/") {
            input = input.slice(2);
            continue;
          }
        } else if (input[0] === "/") {
          if (input[1] === ".") {
            if (input[2] === "/") {
              input = input.slice(2);
              continue;
            } else if (input[2] === ".") {
              if (input[3] === "/") {
                input = input.slice(3);
                if (output.length !== 0) {
                  output.pop();
                }
                continue;
              }
            }
          }
        }
        if ((nextSlash = input.indexOf("/", 1)) === -1) {
          output.push(input);
          break;
        } else {
          output.push(input.slice(0, nextSlash));
          input = input.slice(nextSlash);
        }
      }
      return output.join("");
    }
    function removeDotSegmentsRelative(path) {
      if (path === "" || path[0] === "/") {
        return removeDotSegments(path);
      }
      const segments2 = path.split("/");
      const last = segments2.length - 1;
      const output = [];
      let trailingDirectory = false;
      for (let i = 0; i <= last; i++) {
        const segment = segments2[i];
        if (segment === "." || segment === "..") {
          if (segment === "..") {
            if (output.length !== 0 && output[output.length - 1] !== "..") {
              output.pop();
            } else {
              output.push("..");
            }
          }
          trailingDirectory = i === last;
        } else {
          output.push(segment);
        }
      }
      if (trailingDirectory && output[output.length - 1] !== "..") {
        output.push("");
      }
      if (output.length === 0 || output[0] === "" || output[0].includes(":")) {
        output.unshift(".");
      }
      return output.join("/");
    }
    var HOST_DELIMS = { "@": "%40", "/": "%2F", "?": "%3F", "#": "%23", ":": "%3A" };
    var HOST_DELIM_RE = /[@/?#:]/g;
    var HOST_DELIM_NO_COLON_RE = /[@/?#]/g;
    function reescapeHostDelimiters(host, isIP) {
      const re = isIP ? HOST_DELIM_NO_COLON_RE : HOST_DELIM_RE;
      re.lastIndex = 0;
      return host.replace(re, (ch) => HOST_DELIMS[ch]);
    }
    function normalizePercentEncoding(input, decodeUnreserved = false) {
      if (input.indexOf("%") === -1) {
        return input;
      }
      let output = "";
      for (let i = 0; i < input.length; i++) {
        if (input[i] === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            const normalizedHex = hex.toUpperCase();
            const decoded = String.fromCharCode(parseInt(normalizedHex, 16));
            if (decodeUnreserved && isUnreserved(decoded)) {
              output += decoded;
            } else {
              output += "%" + normalizedHex;
            }
            i += 2;
            continue;
          }
        }
        output += input[i];
      }
      return output;
    }
    function normalizePathEncoding(input) {
      let output = "";
      for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        if (ch === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            const normalizedHex = hex.toUpperCase();
            const decoded = String.fromCharCode(parseInt(normalizedHex, 16));
            if (decoded !== "." && isUnreserved(decoded)) {
              output += decoded;
            } else {
              output += "%" + normalizedHex;
            }
            i += 2;
            continue;
          }
        }
        if (isPathCharacter(ch)) {
          output += ch;
        } else {
          const code2 = input.charCodeAt(i);
          if (code2 < 128) {
            output += isEscapeSafe(code2) ? ch : BYTE_HEX[code2];
          } else if (code2 < 55296 || code2 > 57343) {
            output += percentEncodeNonAscii(code2);
          } else if (code2 <= 56319 && i + 1 < input.length) {
            const low = input.charCodeAt(i + 1);
            if (low >= 56320 && low <= 57343) {
              output += percentEncodeNonAscii(65536 + (code2 - 55296 << 10) + (low - 56320));
              i++;
            } else {
              output += percentEncodeNonAscii(65533);
            }
          } else {
            output += percentEncodeNonAscii(65533);
          }
        }
      }
      return output;
    }
    function serializePathEncoding(input, pathNoScheme = false) {
      let output = "";
      let firstSegment = pathNoScheme && input[0] !== "/";
      for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        if (ch === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            output += "%" + hex.toUpperCase();
            i += 2;
            continue;
          }
        }
        if (ch === "/") {
          firstSegment = false;
        }
        if (isPathCharacter(ch) && (ch !== ":" || !firstSegment)) {
          output += ch;
        } else {
          const code2 = input.charCodeAt(i);
          if (code2 < 128) {
            output += BYTE_HEX[code2];
          } else if (code2 < 55296 || code2 > 57343) {
            output += percentEncodeNonAscii(code2);
          } else if (code2 <= 56319 && i + 1 < input.length) {
            const low = input.charCodeAt(i + 1);
            if (low >= 56320 && low <= 57343) {
              output += percentEncodeNonAscii(65536 + (code2 - 55296 << 10) + (low - 56320));
              i++;
            } else {
              output += percentEncodeNonAscii(65533);
            }
          } else {
            output += percentEncodeNonAscii(65533);
          }
        }
      }
      return output;
    }
    function encodeComponent(input, isAllowed) {
      let output = "";
      for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        if (ch === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            output += "%" + hex.toUpperCase();
            i += 2;
            continue;
          }
        }
        if (isAllowed(ch)) {
          output += ch;
        } else {
          const code2 = input.charCodeAt(i);
          if (code2 < 128) {
            output += BYTE_HEX[code2];
          } else if (code2 < 55296 || code2 > 57343) {
            output += percentEncodeNonAscii(code2);
          } else if (code2 <= 56319 && i + 1 < input.length) {
            const low = input.charCodeAt(i + 1);
            if (low >= 56320 && low <= 57343) {
              output += percentEncodeNonAscii(65536 + (code2 - 55296 << 10) + (low - 56320));
              i++;
            } else {
              output += percentEncodeNonAscii(65533);
            }
          } else {
            output += percentEncodeNonAscii(65533);
          }
        }
      }
      return output;
    }
    function encodeUserinfo(input) {
      return encodeComponent(input, isUserinfoCharacter);
    }
    function encodeQuery(input) {
      return encodeComponent(input, isQueryFragmentCharacter);
    }
    function encodeFragment(input) {
      return encodeComponent(input, isQueryFragmentCharacter);
    }
    function isEscapeSafe(cp) {
      return cp >= 48 && cp <= 57 || cp >= 65 && cp <= 90 || cp >= 97 && cp <= 122 || cp === 42 || cp === 43 || cp === 45 || cp === 46 || cp === 47 || cp === 64 || cp === 95;
    }
    function normalizeQueryFragmentEncoding(input) {
      let output = "";
      for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        if (ch === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            const normalizedHex = hex.toUpperCase();
            const decoded = String.fromCharCode(parseInt(normalizedHex, 16));
            if (isUnreserved(decoded)) {
              output += decoded;
            } else {
              output += "%" + normalizedHex;
            }
            i += 2;
            continue;
          }
        }
        if (isQueryFragmentCharacter(ch)) {
          output += ch;
        } else {
          const code2 = input.charCodeAt(i);
          if (code2 < 128) {
            output += isEscapeSafe(code2) ? ch : BYTE_HEX[code2];
          } else if (code2 < 55296 || code2 > 57343) {
            output += percentEncodeNonAscii(code2);
          } else if (code2 <= 56319 && i + 1 < input.length) {
            const low = input.charCodeAt(i + 1);
            if (low >= 56320 && low <= 57343) {
              output += percentEncodeNonAscii(65536 + (code2 - 55296 << 10) + (low - 56320));
              i++;
            } else {
              output += percentEncodeNonAscii(65533);
            }
          } else {
            output += percentEncodeNonAscii(65533);
          }
        }
      }
      return output;
    }
    function escapePreservingEscapes(input) {
      let output = "";
      for (let i = 0; i < input.length; i++) {
        if (input[i] === "%" && i + 2 < input.length) {
          const hex = input.slice(i + 1, i + 3);
          if (isHexPair(hex)) {
            output += "%" + hex.toUpperCase();
            i += 2;
            continue;
          }
        }
        output += escape(input[i]);
      }
      return output;
    }
    function recomposeAuthority(component) {
      const uriTokens = [];
      if (component.userinfo !== void 0) {
        uriTokens.push(encodeUserinfo(component.userinfo));
        uriTokens.push("@");
      }
      if (component.host !== void 0) {
        let host = component.host;
        if (!isIPv4(host)) {
          let ipV6res = normalizeIPv6(host);
          if (ipV6res.isIPV6 !== true && ipV6res.isIPVFuture !== true) {
            host = normalizePercentEncoding(host, true);
            ipV6res = normalizeIPv6(host);
          }
          if (ipV6res.isIPV6 === true || ipV6res.isIPVFuture === true) {
            host = `[${ipV6res.escapedHost}]`;
          } else {
            host = reescapeHostDelimiters(host, false);
          }
        }
        uriTokens.push(host);
      }
      if (typeof component.port === "number" || typeof component.port === "string") {
        const port = String(component.port);
        if (!isPort(port)) {
          throw new TypeError("URI port is malformed.");
        }
        uriTokens.push(":");
        uriTokens.push(port);
      }
      return uriTokens.length ? uriTokens.join("") : void 0;
    }
    module.exports = {
      nonSimpleDomain,
      recomposeAuthority,
      reescapeHostDelimiters,
      normalizePercentEncoding,
      normalizePathEncoding,
      serializePathEncoding,
      normalizeQueryFragmentEncoding,
      encodeUserinfo,
      encodeQuery,
      encodeFragment,
      escapePreservingEscapes,
      removeDotSegments,
      removeDotSegmentsRelative,
      isIPv4,
      isUUID,
      normalizeIPv6,
      stringArrayToHexStripped
    };
  }
});

// node_modules/fast-uri/lib/schemes.js
var require_schemes = __commonJS({
  "node_modules/fast-uri/lib/schemes.js"(exports, module) {
    "use strict";
    var { isUUID } = require_utils();
    var URN_REG = /^([\da-z][\d\-a-z]{0,31}):((?:[\w!$'()*+,\-./:;=@]|%[\da-f]{2})+)$/iu;
    var supportedSchemeNames = (
      /** @type {const} */
      [
        "http",
        "https",
        "ws",
        "wss",
        "urn",
        "urn:uuid"
      ]
    );
    function isValidSchemeName(name2) {
      return supportedSchemeNames.indexOf(
        /** @type {*} */
        name2
      ) !== -1;
    }
    function wsIsSecure(wsComponent) {
      if (wsComponent.secure === true) {
        return true;
      } else if (wsComponent.secure === false) {
        return false;
      } else if (wsComponent.scheme) {
        return wsComponent.scheme.length === 3 && (wsComponent.scheme[0] === "w" || wsComponent.scheme[0] === "W") && (wsComponent.scheme[1] === "s" || wsComponent.scheme[1] === "S") && (wsComponent.scheme[2] === "s" || wsComponent.scheme[2] === "S");
      } else {
        return false;
      }
    }
    function httpParse(component) {
      if (!component.host) {
        component.error = component.error || "HTTP URIs must have a host.";
      }
      return component;
    }
    function httpSerialize(component) {
      const secure = String(component.scheme).toLowerCase() === "https";
      if (component.port === (secure ? 443 : 80) || component.port === "") {
        component.port = void 0;
      }
      if (!component.path) {
        component.path = "/";
      }
      return component;
    }
    function wsParse(wsComponent) {
      wsComponent.secure = wsIsSecure(wsComponent);
      wsComponent.resourceName = (wsComponent.path || "/") + (wsComponent.query ? "?" + wsComponent.query : "");
      wsComponent.path = void 0;
      wsComponent.query = void 0;
      return wsComponent;
    }
    function wsSerialize(wsComponent) {
      if (wsComponent.port === (wsIsSecure(wsComponent) ? 443 : 80) || wsComponent.port === "") {
        wsComponent.port = void 0;
      }
      if (typeof wsComponent.secure === "boolean") {
        wsComponent.scheme = wsComponent.secure ? "wss" : "ws";
        wsComponent.secure = void 0;
      }
      if (wsComponent.resourceName) {
        const queryIndex = wsComponent.resourceName.indexOf("?");
        const path = queryIndex === -1 ? wsComponent.resourceName : wsComponent.resourceName.slice(0, queryIndex);
        wsComponent.path = path && path !== "/" ? path : void 0;
        wsComponent.query = queryIndex === -1 ? void 0 : wsComponent.resourceName.slice(queryIndex + 1);
        wsComponent.resourceName = void 0;
      }
      wsComponent.fragment = void 0;
      return wsComponent;
    }
    function urnParse(urnComponent, options2) {
      if (!urnComponent.path) {
        urnComponent.error = "URN can not be parsed";
        return urnComponent;
      }
      const matches = urnComponent.path.match(URN_REG);
      if (matches && matches[0] === urnComponent.path) {
        const scheme = options2.scheme || urnComponent.scheme || "urn";
        urnComponent.nid = matches[1].toLowerCase();
        urnComponent.nss = matches[2];
        const urnScheme = `${scheme}:${options2.nid || urnComponent.nid}`;
        const schemeHandler = getSchemeHandler(urnScheme);
        urnComponent.path = void 0;
        if (schemeHandler) {
          urnComponent = schemeHandler.parse(urnComponent, options2);
        }
      } else {
        urnComponent.error = urnComponent.error || "URN can not be parsed.";
      }
      return urnComponent;
    }
    function urnSerialize(urnComponent, options2) {
      if (urnComponent.nid === void 0) {
        throw new Error("URN without nid cannot be serialized");
      }
      const scheme = options2.scheme || urnComponent.scheme || "urn";
      const nid = urnComponent.nid.toLowerCase();
      const urnScheme = `${scheme}:${options2.nid || nid}`;
      const schemeHandler = getSchemeHandler(urnScheme);
      if (schemeHandler) {
        urnComponent = schemeHandler.serialize(urnComponent, options2);
      }
      const uriComponent = urnComponent;
      const nss = urnComponent.nss;
      uriComponent.path = `${nid || options2.nid}:${nss}`;
      options2.skipEscape = true;
      return uriComponent;
    }
    function urnuuidParse(urnComponent, options2) {
      const uuidComponent = urnComponent;
      uuidComponent.uuid = uuidComponent.nss;
      uuidComponent.nss = void 0;
      if (!options2.tolerant && (!uuidComponent.uuid || !isUUID(uuidComponent.uuid))) {
        uuidComponent.error = uuidComponent.error || "UUID is not valid.";
      }
      return uuidComponent;
    }
    function urnuuidSerialize(uuidComponent) {
      const urnComponent = uuidComponent;
      urnComponent.nss = (uuidComponent.uuid || "").toLowerCase();
      return urnComponent;
    }
    var http = (
      /** @type {SchemeHandler} */
      {
        scheme: "http",
        domainHost: true,
        parse: httpParse,
        serialize: httpSerialize
      }
    );
    var https = (
      /** @type {SchemeHandler} */
      {
        scheme: "https",
        domainHost: http.domainHost,
        parse: httpParse,
        serialize: httpSerialize
      }
    );
    var ws = (
      /** @type {SchemeHandler} */
      {
        scheme: "ws",
        domainHost: true,
        parse: wsParse,
        serialize: wsSerialize
      }
    );
    var wss = (
      /** @type {SchemeHandler} */
      {
        scheme: "wss",
        domainHost: ws.domainHost,
        parse: ws.parse,
        serialize: ws.serialize
      }
    );
    var urn = (
      /** @type {SchemeHandler} */
      {
        scheme: "urn",
        parse: urnParse,
        serialize: urnSerialize,
        skipNormalize: true
      }
    );
    var urnuuid = (
      /** @type {SchemeHandler} */
      {
        scheme: "urn:uuid",
        parse: urnuuidParse,
        serialize: urnuuidSerialize,
        skipNormalize: true
      }
    );
    var SCHEMES = (
      /** @type {Record<SchemeName, SchemeHandler>} */
      {
        http,
        https,
        ws,
        wss,
        urn,
        "urn:uuid": urnuuid
      }
    );
    Object.setPrototypeOf(SCHEMES, null);
    function getSchemeHandler(scheme) {
      return scheme && (SCHEMES[
        /** @type {SchemeName} */
        scheme
      ] || SCHEMES[
        /** @type {SchemeName} */
        scheme.toLowerCase()
      ]) || void 0;
    }
    module.exports = {
      wsIsSecure,
      SCHEMES,
      isValidSchemeName,
      getSchemeHandler
    };
  }
});

// node_modules/fast-uri/index.js
var require_fast_uri = __commonJS({
  "node_modules/fast-uri/index.js"(exports, module) {
    "use strict";
    var { normalizeIPv6, removeDotSegments, removeDotSegmentsRelative, recomposeAuthority, normalizePercentEncoding, normalizePathEncoding, serializePathEncoding, normalizeQueryFragmentEncoding, encodeQuery, encodeFragment, reescapeHostDelimiters, isIPv4, nonSimpleDomain } = require_utils();
    var { SCHEMES, getSchemeHandler } = require_schemes();
    var VALID_SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*$/u;
    var MALFORMED_SCHEME_ERROR = "URI scheme is malformed.";
    var MALFORMED_HOST_ERROR = "URI host is malformed.";
    var FORBIDDEN_DOMAIN_HOST_CHARACTER = /[\0-\x20"#/:<>?@[\\\]^`{|}\x7F]/u;
    function validateScheme(scheme) {
      const stringScheme = String(scheme);
      if (!VALID_SCHEME.test(stringScheme)) {
        throw new TypeError(MALFORMED_SCHEME_ERROR);
      }
      return stringScheme;
    }
    function normalize(uri, options2) {
      if (typeof uri === "string") {
        uri = /** @type {T} */
        normalizeString(uri, options2);
      } else if (typeof uri === "object") {
        uri = /** @type {T} */
        parse6(serialize(uri, options2), options2);
      }
      return uri;
    }
    function resolve4(baseURI, relativeURI, options2) {
      const schemelessOptions = options2 ? Object.assign({ scheme: "null" }, options2) : { scheme: "null" };
      const {
        parsed: baseParsed,
        malformedAuthorityOrPort: baseMalformed,
        malformedPercentEncoding: baseMalformedPercentEncoding,
        malformedSchemeSpecific: baseMalformedSchemeSpecific,
        malformedHost: baseMalformedHost,
        malformedScheme: baseMalformedScheme
      } = parseWithStatus(baseURI, schemelessOptions);
      const {
        parsed: relativeParsed,
        malformedAuthorityOrPort: relativeMalformed,
        malformedPercentEncoding: relativeMalformedPercentEncoding,
        malformedSchemeSpecific: relativeMalformedSchemeSpecific,
        malformedHost: relativeMalformedHost,
        malformedScheme: relativeMalformedScheme
      } = parseWithStatus(relativeURI, schemelessOptions);
      if (baseMalformed || relativeMalformed || baseMalformedPercentEncoding || relativeMalformedPercentEncoding || baseMalformedSchemeSpecific || relativeMalformedSchemeSpecific || baseMalformedHost || relativeMalformedHost || baseMalformedScheme || relativeMalformedScheme) {
        throw new Error(baseParsed.error || relativeParsed.error || "URI is malformed.");
      }
      const resolved = resolveComponent(baseParsed, relativeParsed, schemelessOptions, true);
      const resolvedSchemeHandler = getSchemeHandler(options2 && options2.scheme || resolved.scheme);
      const resolvedHost = resolved.host;
      const resolvedHostIsIP = resolvedHost !== void 0 && resolvedHost !== "" && (isIPv4(resolvedHost) || normalizeIPv6(resolvedHost).isIPV6);
      if (hasForbiddenDomainHost(resolved, options2 || {}, resolvedSchemeHandler, resolvedHostIsIP)) {
        throw new Error(MALFORMED_HOST_ERROR);
      }
      canonicalizeHost(resolved, options2 || {}, resolvedSchemeHandler, resolvedHostIsIP);
      const encodedASCIIHost = resolvedHost && resolvedHost.indexOf("%") !== -1 && !new RegExp("\\P{ASCII}", "u").test(resolvedHost);
      if (resolved.error && !encodedASCIIHost) {
        throw new Error(resolved.error);
      }
      schemelessOptions.skipEscape = true;
      return serialize(resolved, schemelessOptions);
    }
    function resolveComponent(base2, relative, options2, skipNormalization) {
      const target2 = {};
      if (!skipNormalization) {
        base2 = parse6(serialize(base2, options2), options2);
        relative = parse6(serialize(relative, options2), options2);
      }
      options2 = options2 || {};
      if (!options2.tolerant && relative.scheme) {
        target2.scheme = relative.scheme;
        target2.userinfo = relative.userinfo;
        target2.host = relative.host;
        target2.port = relative.port;
        target2.path = removeDotSegments(relative.path || "");
        target2.query = relative.query;
      } else {
        if (relative.userinfo !== void 0 || relative.host !== void 0 || relative.port !== void 0) {
          target2.userinfo = relative.userinfo;
          target2.host = relative.host;
          target2.port = relative.port;
          target2.path = removeDotSegments(relative.path || "");
          target2.query = relative.query;
        } else {
          if (!relative.path) {
            target2.path = base2.path;
            if (relative.query !== void 0) {
              target2.query = relative.query;
            } else {
              target2.query = base2.query;
            }
          } else {
            if (relative.path[0] === "/") {
              target2.path = removeDotSegments(relative.path);
            } else {
              const baseHasAuthority = base2.userinfo !== void 0 || base2.host !== void 0 || base2.port !== void 0;
              if (baseHasAuthority && !base2.path) {
                target2.path = "/" + relative.path;
              } else if (!base2.path) {
                target2.path = relative.path;
              } else {
                target2.path = base2.path.slice(0, base2.path.lastIndexOf("/") + 1) + relative.path;
              }
              target2.path = base2.scheme === void 0 && !baseHasAuthority && target2.path[0] !== "/" ? removeDotSegmentsRelative(target2.path) : removeDotSegments(target2.path);
            }
            target2.query = relative.query;
          }
          target2.userinfo = base2.userinfo;
          target2.host = base2.host;
          target2.port = base2.port;
        }
        target2.scheme = base2.scheme;
      }
      target2.fragment = relative.fragment;
      return target2;
    }
    function equal(uriA, uriB, options2) {
      const normalizedA = normalizeComparableURI(uriA, options2);
      const normalizedB = normalizeComparableURI(uriB, options2);
      return normalizedA !== void 0 && normalizedB !== void 0 && normalizedA === normalizedB;
    }
    function serialize(cmpts, opts) {
      const component = {
        host: cmpts.host,
        scheme: cmpts.scheme,
        userinfo: cmpts.userinfo,
        port: cmpts.port,
        path: cmpts.path,
        query: cmpts.query,
        nid: cmpts.nid,
        nss: cmpts.nss,
        uuid: cmpts.uuid,
        fragment: cmpts.fragment,
        reference: cmpts.reference,
        resourceName: cmpts.resourceName,
        secure: cmpts.secure,
        error: ""
      };
      const options2 = Object.assign({}, opts);
      const uriTokens = [];
      if (component.scheme) {
        component.scheme = validateScheme(component.scheme);
      }
      const schemeHandler = getSchemeHandler(options2.scheme || component.scheme);
      if (schemeHandler && schemeHandler.serialize) schemeHandler.serialize(component, options2);
      const hasAuthority = component.userinfo !== void 0 || component.host !== void 0 || component.port !== void 0;
      const schemelessReference = (component.scheme === void 0 || options2.reference === "suffix") && !hasAuthority;
      const pathNoScheme = !options2.skipEscape && schemelessReference;
      if (component.path !== void 0) {
        if (!options2.skipEscape) {
          component.path = serializePathEncoding(component.path, pathNoScheme);
        } else {
          component.path = normalizePercentEncoding(component.path);
        }
      }
      if (options2.reference !== "suffix" && component.scheme) {
        component.scheme = validateScheme(component.scheme);
        uriTokens.push(component.scheme, ":");
      }
      const authority = recomposeAuthority(component);
      if (authority !== void 0) {
        if (options2.reference !== "suffix") {
          uriTokens.push("//");
        }
        uriTokens.push(authority);
        if (component.path && component.path[0] !== "/") {
          uriTokens.push("/");
        }
      }
      if (component.path !== void 0) {
        let s = component.path;
        if (!options2.absolutePath && (!schemeHandler || !schemeHandler.absolutePath)) {
          s = schemelessReference && s[0] !== "/" ? removeDotSegmentsRelative(s) : removeDotSegments(s);
        }
        if (schemelessReference) {
          s = serializePathEncoding(s, true);
        }
        if (authority === void 0 && s[0] === "/" && s[1] === "/") {
          s = "/%2F" + s.slice(2);
        }
        uriTokens.push(s);
      }
      if (component.query !== void 0) {
        uriTokens.push("?", encodeQuery(component.query));
      }
      if (component.fragment !== void 0) {
        uriTokens.push("#", encodeFragment(component.fragment));
      }
      return uriTokens.join("");
    }
    var URI_PARSE = /^(?:([^#/:?]+):)?(?:\/\/((?:([^#/?@]*)@)?(\[[^#/?\]]+\]|[^#/:?]*)(?::(\d*))?))?([^#?]*)(?:\?([^#]*))?(?:#((?:.|[\n\r])*))?/u;
    var AUTHORITY_PREFIX = /^(?:[^#/:?]+:)?\/\/([^/?#]*)/;
    var AUTHORITY_INTRODUCER_REGION = /^(?:[^#/:?]+:)?([/\\\t\n\r]*)/;
    function getParseError(parsed2, matches) {
      if (matches[2] !== void 0 && parsed2.path && parsed2.path[0] !== "/") {
        return 'URI path must start with "/" when authority is present.';
      }
      if (typeof parsed2.port === "number" && (parsed2.port < 0 || parsed2.port > 65535)) {
        return "URI port is malformed.";
      }
      return void 0;
    }
    function hasMalformedPercentEncoding(component) {
      if (component === void 0) return false;
      let percent = component.indexOf("%");
      while (percent !== -1) {
        if (percent + 2 >= component.length || !/^[\da-f]{2}$/iu.test(component.slice(percent + 1, percent + 3))) {
          return true;
        }
        percent = component.indexOf("%", percent + 3);
      }
      return false;
    }
    function isIPLiteral(host) {
      return host[0] === "[" && host[host.length - 1] === "]";
    }
    function hasMalformedComponentPercentEncoding(matches) {
      const host = matches[4];
      return hasMalformedPercentEncoding(matches[3]) || host !== void 0 && !isIPLiteral(host) && hasMalformedPercentEncoding(host) || hasMalformedPercentEncoding(matches[6]) || hasMalformedPercentEncoding(matches[7]) || hasMalformedPercentEncoding(matches[8]);
    }
    function canonicalizeHost(parsed2, options2, schemeHandler, isIP) {
      if (hasForbiddenDomainHost(parsed2, options2, schemeHandler, isIP)) {
        parsed2.error = parsed2.error || MALFORMED_HOST_ERROR;
        return true;
      }
      if (!options2.unicodeSupport && (!schemeHandler || !schemeHandler.unicodeSupport) && parsed2.host && !isIPLiteral(parsed2.host) && (options2.domainHost || schemeHandler && schemeHandler.domainHost) && isIP === false && nonSimpleDomain(parsed2.host)) {
        let url;
        try {
          url = new URL("http://" + parsed2.host);
        } catch (e) {
          parsed2.error = parsed2.error || "Host's domain name can not be converted to ASCII: " + e;
          return true;
        }
        if (!isHostOnlyURL(url)) {
          parsed2.error = parsed2.error || MALFORMED_HOST_ERROR;
          return true;
        }
        parsed2.host = url.hostname;
      }
      return false;
    }
    function hasForbiddenDomainHost(parsed2, options2, schemeHandler, isIP) {
      return Boolean(
        parsed2.host && isIP === false && !isIPLiteral(parsed2.host) && (options2.domainHost || schemeHandler && schemeHandler.domainHost) && FORBIDDEN_DOMAIN_HOST_CHARACTER.test(parsed2.host)
      );
    }
    function isHostOnlyURL(url) {
      return url.username === "" && url.password === "" && url.port === "" && url.pathname === "/" && url.search === "" && url.hash === "" && url.hostname !== "";
    }
    function parseWithStatus(uri, opts) {
      const options2 = Object.assign({}, opts);
      const parsed2 = {
        scheme: void 0,
        userinfo: void 0,
        host: "",
        port: void 0,
        path: "",
        query: void 0,
        fragment: void 0
      };
      let malformedAuthorityOrPort = false;
      let malformedPercentEncoding = false;
      let malformedSchemeSpecific = false;
      let malformedHost = false;
      let malformedIPLiteral = false;
      let malformedScheme = false;
      let isIP = false;
      if (options2.reference === "suffix") {
        if (options2.scheme) {
          uri = options2.scheme + ":" + uri;
        } else {
          uri = "//" + uri;
        }
      }
      const authorityMatch = uri.match(AUTHORITY_PREFIX);
      if (authorityMatch !== null && authorityMatch[1].indexOf("\\") !== -1) {
        parsed2.error = "URI authority must not contain a literal backslash.";
        malformedAuthorityOrPort = true;
      }
      const introducerMatch = uri.match(AUTHORITY_INTRODUCER_REGION);
      if (introducerMatch !== null) {
        const region = introducerMatch[1];
        const normalizedRegion = region.replace(/[\t\n\r]/g, "");
        if (normalizedRegion.length >= 2) {
          if (normalizedRegion.slice(0, 2) !== "//") {
            parsed2.error = parsed2.error || "URI authority must not contain a literal backslash.";
            malformedAuthorityOrPort = true;
          } else if (region.length !== normalizedRegion.length) {
            parsed2.error = parsed2.error || "URI authority introducer must not contain whitespace.";
            malformedAuthorityOrPort = true;
          }
        }
      }
      const matches = uri.match(URI_PARSE);
      if (matches) {
        parsed2.scheme = matches[1];
        parsed2.userinfo = matches[3];
        parsed2.host = matches[4];
        parsed2.port = parseInt(matches[5], 10);
        parsed2.path = matches[6] || "";
        parsed2.query = matches[7];
        parsed2.fragment = matches[8];
        if (parsed2.scheme !== void 0) {
          if (VALID_SCHEME.test(parsed2.scheme)) {
            parsed2.scheme = parsed2.scheme.toLowerCase();
          } else {
            parsed2.error = parsed2.error || MALFORMED_SCHEME_ERROR;
            malformedScheme = true;
          }
        }
        malformedPercentEncoding = hasMalformedComponentPercentEncoding(matches);
        if (malformedPercentEncoding) {
          parsed2.error = parsed2.error || "URI contains malformed percent-encoding.";
        }
        if (isNaN(parsed2.port)) {
          parsed2.port = matches[5];
        }
        const parseError = getParseError(parsed2, matches);
        if (parseError !== void 0) {
          parsed2.error = parsed2.error || parseError;
          malformedAuthorityOrPort = true;
        }
        if (parsed2.host) {
          const ipv4result = isIPv4(parsed2.host);
          if (ipv4result === false) {
            const bracketedIPLiteral = isIPLiteral(parsed2.host);
            const hasIPLiteralBracket = parsed2.host.indexOf("[") !== -1 || parsed2.host.indexOf("]") !== -1;
            const ipv6result = normalizeIPv6(parsed2.host);
            isIP = ipv6result.isIPV6 || ipv6result.isIPVFuture === true;
            malformedIPLiteral = hasIPLiteralBracket && (!bracketedIPLiteral || ipv6result.error === true);
            parsed2.host = isIP ? ipv6result.host : ipv6result.host.toLowerCase();
            if (malformedIPLiteral) {
              parsed2.error = parsed2.error || MALFORMED_HOST_ERROR;
              malformedAuthorityOrPort = true;
            }
          } else {
            isIP = true;
          }
        }
        if (parsed2.scheme === void 0 && parsed2.userinfo === void 0 && parsed2.host === void 0 && parsed2.port === void 0 && parsed2.query === void 0 && !parsed2.path) {
          parsed2.reference = "same-document";
        } else if (parsed2.scheme === void 0) {
          parsed2.reference = "relative";
        } else if (parsed2.fragment === void 0) {
          parsed2.reference = "absolute";
        } else {
          parsed2.reference = "uri";
        }
        if (options2.reference && options2.reference !== "suffix" && options2.reference !== parsed2.reference) {
          parsed2.error = parsed2.error || "URI is not a " + options2.reference + " reference.";
        }
        const schemeHandler = getSchemeHandler(options2.scheme || parsed2.scheme);
        if (!malformedIPLiteral) {
          malformedHost = canonicalizeHost(parsed2, options2, schemeHandler, isIP);
        }
        if (uri.indexOf("%") !== -1 && parsed2.host !== void 0 && !malformedIPLiteral) {
          let host = isIP ? parsed2.host : normalizePercentEncoding(parsed2.host, true);
          if (!isIP) {
            host = normalizePercentEncoding(host.toLowerCase());
          }
          parsed2.host = isIP || options2.scheme !== "null" ? reescapeHostDelimiters(host, isIP) : host;
        }
        if (!schemeHandler || schemeHandler && !schemeHandler.skipNormalize) {
          if (parsed2.path) {
            parsed2.path = normalizePathEncoding(parsed2.path);
          }
          if (parsed2.query) {
            parsed2.query = normalizeQueryFragmentEncoding(parsed2.query);
          }
          if (parsed2.fragment) {
            parsed2.fragment = normalizeQueryFragmentEncoding(parsed2.fragment);
          }
        }
        if (schemeHandler && schemeHandler.parse) {
          schemeHandler.parse(parsed2, options2);
          if (schemeHandler === SCHEMES.urn && parsed2.nid === void 0) {
            malformedSchemeSpecific = true;
          }
        }
      } else {
        parsed2.error = parsed2.error || "URI can not be parsed.";
      }
      return { parsed: parsed2, malformedAuthorityOrPort, malformedPercentEncoding, malformedSchemeSpecific, malformedHost, malformedScheme };
    }
    function parse6(uri, opts) {
      return parseWithStatus(uri, opts).parsed;
    }
    function normalizeString(uri, opts) {
      return normalizeStringWithStatus(uri, opts).normalized;
    }
    function normalizeStringWithStatus(uri, opts) {
      const { parsed: parsed2, malformedAuthorityOrPort, malformedPercentEncoding, malformedSchemeSpecific, malformedHost, malformedScheme } = parseWithStatus(uri, opts);
      return {
        normalized: malformedAuthorityOrPort || malformedPercentEncoding || malformedSchemeSpecific || malformedHost || malformedScheme ? uri : serialize(parsed2, opts),
        malformedAuthorityOrPort,
        malformedPercentEncoding,
        malformedSchemeSpecific,
        malformedHost,
        malformedScheme
      };
    }
    function normalizeComparableURI(uri, opts) {
      if (typeof uri !== "string" && typeof uri !== "object") {
        return void 0;
      }
      let value;
      try {
        value = typeof uri === "string" ? uri : serialize(uri, opts);
      } catch {
        return void 0;
      }
      const { normalized, malformedAuthorityOrPort, malformedPercentEncoding, malformedSchemeSpecific, malformedHost, malformedScheme } = normalizeStringWithStatus(value, opts);
      return malformedAuthorityOrPort || malformedPercentEncoding || malformedSchemeSpecific || malformedHost || malformedScheme ? void 0 : normalized;
    }
    var fastUri = {
      SCHEMES,
      normalize,
      resolve: resolve4,
      resolveComponent,
      equal,
      serialize,
      parse: parse6
    };
    module.exports = fastUri;
    module.exports.default = fastUri;
    module.exports.fastUri = fastUri;
  }
});

// node_modules/ajv/dist/runtime/uri.js
var require_uri = __commonJS({
  "node_modules/ajv/dist/runtime/uri.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var uri = require_fast_uri();
    uri.code = 'require("ajv/dist/runtime/uri").default';
    exports.default = uri;
  }
});

// node_modules/ajv/dist/core.js
var require_core = __commonJS({
  "node_modules/ajv/dist/core.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.CodeGen = exports.Name = exports.nil = exports.stringify = exports.str = exports._ = exports.KeywordCxt = void 0;
    var validate_1 = require_validate();
    Object.defineProperty(exports, "KeywordCxt", { enumerable: true, get: function() {
      return validate_1.KeywordCxt;
    } });
    var codegen_1 = require_codegen();
    Object.defineProperty(exports, "_", { enumerable: true, get: function() {
      return codegen_1._;
    } });
    Object.defineProperty(exports, "str", { enumerable: true, get: function() {
      return codegen_1.str;
    } });
    Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
      return codegen_1.stringify;
    } });
    Object.defineProperty(exports, "nil", { enumerable: true, get: function() {
      return codegen_1.nil;
    } });
    Object.defineProperty(exports, "Name", { enumerable: true, get: function() {
      return codegen_1.Name;
    } });
    Object.defineProperty(exports, "CodeGen", { enumerable: true, get: function() {
      return codegen_1.CodeGen;
    } });
    var validation_error_1 = require_validation_error();
    var ref_error_1 = require_ref_error();
    var rules_1 = require_rules();
    var compile_1 = require_compile();
    var codegen_2 = require_codegen();
    var resolve_1 = require_resolve();
    var dataType_1 = require_dataType();
    var util_1 = require_util();
    var $dataRefSchema = require_data();
    var uri_1 = require_uri();
    var defaultRegExp = (str, flags2) => new RegExp(str, flags2);
    defaultRegExp.code = "new RegExp";
    var META_IGNORE_OPTIONS = ["removeAdditional", "useDefaults", "coerceTypes"];
    var EXT_SCOPE_NAMES = /* @__PURE__ */ new Set([
      "validate",
      "serialize",
      "parse",
      "wrapper",
      "root",
      "schema",
      "keyword",
      "pattern",
      "formats",
      "validate$data",
      "func",
      "obj",
      "Error"
    ]);
    var removedOptions = {
      errorDataPath: "",
      format: "`validateFormats: false` can be used instead.",
      nullable: '"nullable" keyword is supported by default.',
      jsonPointers: "Deprecated jsPropertySyntax can be used instead.",
      extendRefs: "Deprecated ignoreKeywordsWithRef can be used instead.",
      missingRefs: "Pass empty schema with $id that should be ignored to ajv.addSchema.",
      processCode: "Use option `code: {process: (code, schemaEnv: object) => string}`",
      sourceCode: "Use option `code: {source: true}`",
      strictDefaults: "It is default now, see option `strict`.",
      strictKeywords: "It is default now, see option `strict`.",
      uniqueItems: '"uniqueItems" keyword is always validated.',
      unknownFormats: "Disable strict mode or pass `true` to `ajv.addFormat` (or `formats` option).",
      cache: "Map is used as cache, schema object as key.",
      serialize: "Map is used as cache, schema object as key.",
      ajvErrors: "It is default now."
    };
    var deprecatedOptions = {
      ignoreKeywordsWithRef: "",
      jsPropertySyntax: "",
      unicode: '"minLength"/"maxLength" account for unicode characters by default.'
    };
    var MAX_EXPRESSION = 200;
    function requiredOptions(o) {
      var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x, _y, _z, _0;
      const s = o.strict;
      const _optz = (_a = o.code) === null || _a === void 0 ? void 0 : _a.optimize;
      const optimize = _optz === true || _optz === void 0 ? 1 : _optz || 0;
      const regExp = (_c = (_b = o.code) === null || _b === void 0 ? void 0 : _b.regExp) !== null && _c !== void 0 ? _c : defaultRegExp;
      const uriResolver = (_d = o.uriResolver) !== null && _d !== void 0 ? _d : uri_1.default;
      return {
        strictSchema: (_f = (_e = o.strictSchema) !== null && _e !== void 0 ? _e : s) !== null && _f !== void 0 ? _f : true,
        strictNumbers: (_h = (_g = o.strictNumbers) !== null && _g !== void 0 ? _g : s) !== null && _h !== void 0 ? _h : true,
        strictTypes: (_k = (_j = o.strictTypes) !== null && _j !== void 0 ? _j : s) !== null && _k !== void 0 ? _k : "log",
        strictTuples: (_m = (_l = o.strictTuples) !== null && _l !== void 0 ? _l : s) !== null && _m !== void 0 ? _m : "log",
        strictRequired: (_p = (_o = o.strictRequired) !== null && _o !== void 0 ? _o : s) !== null && _p !== void 0 ? _p : false,
        code: o.code ? { ...o.code, optimize, regExp } : { optimize, regExp },
        loopRequired: (_q = o.loopRequired) !== null && _q !== void 0 ? _q : MAX_EXPRESSION,
        loopEnum: (_r = o.loopEnum) !== null && _r !== void 0 ? _r : MAX_EXPRESSION,
        meta: (_s = o.meta) !== null && _s !== void 0 ? _s : true,
        messages: (_t = o.messages) !== null && _t !== void 0 ? _t : true,
        inlineRefs: (_u = o.inlineRefs) !== null && _u !== void 0 ? _u : true,
        schemaId: (_v = o.schemaId) !== null && _v !== void 0 ? _v : "$id",
        addUsedSchema: (_w = o.addUsedSchema) !== null && _w !== void 0 ? _w : true,
        validateSchema: (_x = o.validateSchema) !== null && _x !== void 0 ? _x : true,
        validateFormats: (_y = o.validateFormats) !== null && _y !== void 0 ? _y : true,
        unicodeRegExp: (_z = o.unicodeRegExp) !== null && _z !== void 0 ? _z : true,
        int32range: (_0 = o.int32range) !== null && _0 !== void 0 ? _0 : true,
        uriResolver
      };
    }
    var Ajv2 = class {
      constructor(opts = {}) {
        this.schemas = {};
        this.refs = {};
        this.formats = /* @__PURE__ */ Object.create(null);
        this._compilations = /* @__PURE__ */ new Set();
        this._loading = {};
        this._cache = /* @__PURE__ */ new Map();
        opts = this.opts = { ...opts, ...requiredOptions(opts) };
        const { es5, lines: lines2 } = this.opts.code;
        this.scope = new codegen_2.ValueScope({ scope: {}, prefixes: EXT_SCOPE_NAMES, es5, lines: lines2 });
        this.logger = getLogger(opts.logger);
        const formatOpt = opts.validateFormats;
        opts.validateFormats = false;
        this.RULES = (0, rules_1.getRules)();
        checkOptions.call(this, removedOptions, opts, "NOT SUPPORTED");
        checkOptions.call(this, deprecatedOptions, opts, "DEPRECATED", "warn");
        this._metaOpts = getMetaSchemaOptions.call(this);
        if (opts.formats)
          addInitialFormats.call(this);
        this._addVocabularies();
        this._addDefaultMetaSchema();
        if (opts.keywords)
          addInitialKeywords.call(this, opts.keywords);
        if (typeof opts.meta == "object")
          this.addMetaSchema(opts.meta);
        addInitialSchemas.call(this);
        opts.validateFormats = formatOpt;
      }
      _addVocabularies() {
        this.addKeyword("$async");
      }
      _addDefaultMetaSchema() {
        const { $data, meta, schemaId } = this.opts;
        let _dataRefSchema = $dataRefSchema;
        if (schemaId === "id") {
          _dataRefSchema = { ...$dataRefSchema };
          _dataRefSchema.id = _dataRefSchema.$id;
          delete _dataRefSchema.$id;
        }
        if (meta && $data)
          this.addMetaSchema(_dataRefSchema, _dataRefSchema[schemaId], false);
      }
      defaultMeta() {
        const { meta, schemaId } = this.opts;
        return this.opts.defaultMeta = typeof meta == "object" ? meta[schemaId] || meta : void 0;
      }
      validate(schemaKeyRef, data) {
        let v;
        if (typeof schemaKeyRef == "string") {
          v = this.getSchema(schemaKeyRef);
          if (!v)
            throw new Error(`no schema with key or ref "${schemaKeyRef}"`);
        } else {
          v = this.compile(schemaKeyRef);
        }
        const valid = v(data);
        if (!("$async" in v))
          this.errors = v.errors;
        return valid;
      }
      compile(schema, _meta) {
        const sch = this._addSchema(schema, _meta);
        return sch.validate || this._compileSchemaEnv(sch);
      }
      compileAsync(schema, meta) {
        if (typeof this.opts.loadSchema != "function") {
          throw new Error("options.loadSchema should be a function");
        }
        const { loadSchema } = this.opts;
        return runCompileAsync.call(this, schema, meta);
        async function runCompileAsync(_schema, _meta) {
          await loadMetaSchema.call(this, _schema.$schema);
          const sch = this._addSchema(_schema, _meta);
          return sch.validate || _compileAsync.call(this, sch);
        }
        async function loadMetaSchema($ref) {
          if ($ref && !this.getSchema($ref)) {
            await runCompileAsync.call(this, { $ref }, true);
          }
        }
        async function _compileAsync(sch) {
          try {
            return this._compileSchemaEnv(sch);
          } catch (e) {
            if (!(e instanceof ref_error_1.default))
              throw e;
            checkLoaded.call(this, e);
            await loadMissingSchema.call(this, e.missingSchema);
            return _compileAsync.call(this, sch);
          }
        }
        function checkLoaded({ missingSchema: ref, missingRef }) {
          if (this.refs[ref]) {
            throw new Error(`AnySchema ${ref} is loaded but ${missingRef} cannot be resolved`);
          }
        }
        async function loadMissingSchema(ref) {
          const _schema = await _loadSchema.call(this, ref);
          if (!this.refs[ref])
            await loadMetaSchema.call(this, _schema.$schema);
          if (!this.refs[ref])
            this.addSchema(_schema, ref, meta);
        }
        async function _loadSchema(ref) {
          const p = this._loading[ref];
          if (p)
            return p;
          try {
            return await (this._loading[ref] = loadSchema(ref));
          } finally {
            delete this._loading[ref];
          }
        }
      }
      // Adds schema to the instance
      addSchema(schema, key, _meta, _validateSchema = this.opts.validateSchema) {
        if (Array.isArray(schema)) {
          for (const sch of schema)
            this.addSchema(sch, void 0, _meta, _validateSchema);
          return this;
        }
        let id;
        if (typeof schema === "object") {
          const { schemaId } = this.opts;
          id = schema[schemaId];
          if (id !== void 0 && typeof id != "string") {
            throw new Error(`schema ${schemaId} must be string`);
          }
        }
        key = (0, resolve_1.normalizeId)(key || id);
        this._checkUnique(key);
        this.schemas[key] = this._addSchema(schema, _meta, key, _validateSchema, true);
        return this;
      }
      // Add schema that will be used to validate other schemas
      // options in META_IGNORE_OPTIONS are alway set to false
      addMetaSchema(schema, key, _validateSchema = this.opts.validateSchema) {
        this.addSchema(schema, key, true, _validateSchema);
        return this;
      }
      //  Validate schema against its meta-schema
      validateSchema(schema, throwOrLogError) {
        if (typeof schema == "boolean")
          return true;
        let $schema;
        $schema = schema.$schema;
        if ($schema !== void 0 && typeof $schema != "string") {
          throw new Error("$schema must be a string");
        }
        $schema = $schema || this.opts.defaultMeta || this.defaultMeta();
        if (!$schema) {
          this.logger.warn("meta-schema not available");
          this.errors = null;
          return true;
        }
        const valid = this.validate($schema, schema);
        if (!valid && throwOrLogError) {
          const message = "schema is invalid: " + this.errorsText();
          if (this.opts.validateSchema === "log")
            this.logger.error(message);
          else
            throw new Error(message);
        }
        return valid;
      }
      // Get compiled schema by `key` or `ref`.
      // (`key` that was passed to `addSchema` or full schema reference - `schema.$id` or resolved id)
      getSchema(keyRef) {
        let sch;
        while (typeof (sch = getSchEnv.call(this, keyRef)) == "string")
          keyRef = sch;
        if (sch === void 0) {
          const { schemaId } = this.opts;
          const root5 = new compile_1.SchemaEnv({ schema: {}, schemaId });
          sch = compile_1.resolveSchema.call(this, root5, keyRef);
          if (!sch)
            return;
          this.refs[keyRef] = sch;
        }
        return sch.validate || this._compileSchemaEnv(sch);
      }
      // Remove cached schema(s).
      // If no parameter is passed all schemas but meta-schemas are removed.
      // If RegExp is passed all schemas with key/id matching pattern but meta-schemas are removed.
      // Even if schema is referenced by other schemas it still can be removed as other schemas have local references.
      removeSchema(schemaKeyRef) {
        if (schemaKeyRef instanceof RegExp) {
          this._removeAllSchemas(this.schemas, schemaKeyRef);
          this._removeAllSchemas(this.refs, schemaKeyRef);
          return this;
        }
        switch (typeof schemaKeyRef) {
          case "undefined":
            this._removeAllSchemas(this.schemas);
            this._removeAllSchemas(this.refs);
            this._cache.clear();
            return this;
          case "string": {
            const sch = getSchEnv.call(this, schemaKeyRef);
            if (typeof sch == "object")
              this._cache.delete(sch.schema);
            delete this.schemas[schemaKeyRef];
            delete this.refs[schemaKeyRef];
            return this;
          }
          case "object": {
            const cacheKey = schemaKeyRef;
            this._cache.delete(cacheKey);
            let id = schemaKeyRef[this.opts.schemaId];
            if (id) {
              id = (0, resolve_1.normalizeId)(id);
              delete this.schemas[id];
              delete this.refs[id];
            }
            return this;
          }
          default:
            throw new Error("ajv.removeSchema: invalid parameter");
        }
      }
      // add "vocabulary" - a collection of keywords
      addVocabulary(definitions) {
        for (const def of definitions)
          this.addKeyword(def);
        return this;
      }
      addKeyword(kwdOrDef, def) {
        let keyword;
        if (typeof kwdOrDef == "string") {
          keyword = kwdOrDef;
          if (typeof def == "object") {
            this.logger.warn("these parameters are deprecated, see docs for addKeyword");
            def.keyword = keyword;
          }
        } else if (typeof kwdOrDef == "object" && def === void 0) {
          def = kwdOrDef;
          keyword = def.keyword;
          if (Array.isArray(keyword) && !keyword.length) {
            throw new Error("addKeywords: keyword must be string or non-empty array");
          }
        } else {
          throw new Error("invalid addKeywords parameters");
        }
        checkKeyword.call(this, keyword, def);
        if (!def) {
          (0, util_1.eachItem)(keyword, (kwd) => addRule.call(this, kwd));
          return this;
        }
        keywordMetaschema.call(this, def);
        const definition = {
          ...def,
          type: (0, dataType_1.getJSONTypes)(def.type),
          schemaType: (0, dataType_1.getJSONTypes)(def.schemaType)
        };
        (0, util_1.eachItem)(keyword, definition.type.length === 0 ? (k) => addRule.call(this, k, definition) : (k) => definition.type.forEach((t) => addRule.call(this, k, definition, t)));
        return this;
      }
      getKeyword(keyword) {
        const rule = this.RULES.all[keyword];
        return typeof rule == "object" ? rule.definition : !!rule;
      }
      // Remove keyword
      removeKeyword(keyword) {
        const { RULES } = this;
        delete RULES.keywords[keyword];
        delete RULES.all[keyword];
        for (const group of RULES.rules) {
          const i = group.rules.findIndex((rule) => rule.keyword === keyword);
          if (i >= 0)
            group.rules.splice(i, 1);
        }
        return this;
      }
      // Add format
      addFormat(name2, format) {
        if (typeof format == "string")
          format = new RegExp(format);
        this.formats[name2] = format;
        return this;
      }
      errorsText(errors = this.errors, { separator = ", ", dataVar = "data" } = {}) {
        if (!errors || errors.length === 0)
          return "No errors";
        return errors.map((e) => `${dataVar}${e.instancePath} ${e.message}`).reduce((text3, msg) => text3 + separator + msg);
      }
      $dataMetaSchema(metaSchema, keywordsJsonPointers) {
        const rules2 = this.RULES.all;
        metaSchema = JSON.parse(JSON.stringify(metaSchema));
        for (const jsonPointer of keywordsJsonPointers) {
          const segments2 = jsonPointer.split("/").slice(1);
          let keywords = metaSchema;
          for (const seg of segments2)
            keywords = keywords[seg];
          for (const key in rules2) {
            const rule = rules2[key];
            if (typeof rule != "object")
              continue;
            const { $data } = rule.definition;
            const schema = keywords[key];
            if ($data && schema)
              keywords[key] = schemaOrData(schema);
          }
        }
        return metaSchema;
      }
      _removeAllSchemas(schemas, regex) {
        for (const keyRef in schemas) {
          const sch = schemas[keyRef];
          if (!regex || regex.test(keyRef)) {
            if (typeof sch == "string") {
              delete schemas[keyRef];
            } else if (sch && !sch.meta) {
              this._cache.delete(sch.schema);
              delete schemas[keyRef];
            }
          }
        }
      }
      _addSchema(schema, meta, baseId, validateSchema = this.opts.validateSchema, addSchema = this.opts.addUsedSchema) {
        let id;
        const { schemaId } = this.opts;
        if (typeof schema == "object") {
          id = schema[schemaId];
        } else {
          if (this.opts.jtd)
            throw new Error("schema must be object");
          else if (typeof schema != "boolean")
            throw new Error("schema must be object or boolean");
        }
        let sch = this._cache.get(schema);
        if (sch !== void 0)
          return sch;
        baseId = (0, resolve_1.normalizeId)(id || baseId);
        const localRefs = resolve_1.getSchemaRefs.call(this, schema, baseId);
        sch = new compile_1.SchemaEnv({ schema, schemaId, meta, baseId, localRefs });
        this._cache.set(sch.schema, sch);
        if (addSchema && !baseId.startsWith("#")) {
          if (baseId)
            this._checkUnique(baseId);
          this.refs[baseId] = sch;
        }
        if (validateSchema)
          this.validateSchema(schema, true);
        return sch;
      }
      _checkUnique(id) {
        if (this.schemas[id] || this.refs[id]) {
          throw new Error(`schema with key or id "${id}" already exists`);
        }
      }
      _compileSchemaEnv(sch) {
        if (sch.meta)
          this._compileMetaSchema(sch);
        else
          compile_1.compileSchema.call(this, sch);
        if (!sch.validate)
          throw new Error("ajv implementation error");
        return sch.validate;
      }
      _compileMetaSchema(sch) {
        const currentOpts = this.opts;
        this.opts = this._metaOpts;
        try {
          compile_1.compileSchema.call(this, sch);
        } finally {
          this.opts = currentOpts;
        }
      }
    };
    Ajv2.ValidationError = validation_error_1.default;
    Ajv2.MissingRefError = ref_error_1.default;
    exports.default = Ajv2;
    function checkOptions(checkOpts, options2, msg, log2 = "error") {
      for (const key in checkOpts) {
        const opt = key;
        if (opt in options2)
          this.logger[log2](`${msg}: option ${key}. ${checkOpts[opt]}`);
      }
    }
    function getSchEnv(keyRef) {
      keyRef = (0, resolve_1.normalizeId)(keyRef);
      return this.schemas[keyRef] || this.refs[keyRef];
    }
    function addInitialSchemas() {
      const optsSchemas = this.opts.schemas;
      if (!optsSchemas)
        return;
      if (Array.isArray(optsSchemas))
        this.addSchema(optsSchemas);
      else
        for (const key in optsSchemas)
          this.addSchema(optsSchemas[key], key);
    }
    function addInitialFormats() {
      for (const name2 in this.opts.formats) {
        const format = this.opts.formats[name2];
        if (format)
          this.addFormat(name2, format);
      }
    }
    function addInitialKeywords(defs) {
      if (Array.isArray(defs)) {
        this.addVocabulary(defs);
        return;
      }
      this.logger.warn("keywords option as map is deprecated, pass array");
      for (const keyword in defs) {
        const def = defs[keyword];
        if (!def.keyword)
          def.keyword = keyword;
        this.addKeyword(def);
      }
    }
    function getMetaSchemaOptions() {
      const metaOpts = { ...this.opts };
      for (const opt of META_IGNORE_OPTIONS)
        delete metaOpts[opt];
      return metaOpts;
    }
    var noLogs = { log() {
    }, warn() {
    }, error() {
    } };
    function getLogger(logger) {
      if (logger === false)
        return noLogs;
      if (logger === void 0)
        return console;
      if (logger.log && logger.warn && logger.error)
        return logger;
      throw new Error("logger must implement log, warn and error methods");
    }
    var KEYWORD_NAME = /^[a-z_$][a-z0-9_$:-]*$/i;
    function checkKeyword(keyword, def) {
      const { RULES } = this;
      (0, util_1.eachItem)(keyword, (kwd) => {
        if (RULES.keywords[kwd])
          throw new Error(`Keyword ${kwd} is already defined`);
        if (!KEYWORD_NAME.test(kwd))
          throw new Error(`Keyword ${kwd} has invalid name`);
      });
      if (!def)
        return;
      if (def.$data && !("code" in def || "validate" in def)) {
        throw new Error('$data keyword must have "code" or "validate" function');
      }
    }
    function addRule(keyword, definition, dataType) {
      var _a;
      const post = definition === null || definition === void 0 ? void 0 : definition.post;
      if (dataType && post)
        throw new Error('keyword with "post" flag cannot have "type"');
      const { RULES } = this;
      let ruleGroup = post ? RULES.post : RULES.rules.find(({ type: t }) => t === dataType);
      if (!ruleGroup) {
        ruleGroup = { type: dataType, rules: [] };
        RULES.rules.push(ruleGroup);
      }
      RULES.keywords[keyword] = true;
      if (!definition)
        return;
      const rule = {
        keyword,
        definition: {
          ...definition,
          type: (0, dataType_1.getJSONTypes)(definition.type),
          schemaType: (0, dataType_1.getJSONTypes)(definition.schemaType)
        }
      };
      if (definition.before)
        addBeforeRule.call(this, ruleGroup, rule, definition.before);
      else
        ruleGroup.rules.push(rule);
      RULES.all[keyword] = rule;
      (_a = definition.implements) === null || _a === void 0 ? void 0 : _a.forEach((kwd) => this.addKeyword(kwd));
    }
    function addBeforeRule(ruleGroup, rule, before) {
      const i = ruleGroup.rules.findIndex((_rule) => _rule.keyword === before);
      if (i >= 0) {
        ruleGroup.rules.splice(i, 0, rule);
      } else {
        ruleGroup.rules.push(rule);
        this.logger.warn(`rule ${before} is not defined`);
      }
    }
    function keywordMetaschema(def) {
      let { metaSchema } = def;
      if (metaSchema === void 0)
        return;
      if (def.$data && this.opts.$data)
        metaSchema = schemaOrData(metaSchema);
      def.validateSchema = this.compile(metaSchema, true);
    }
    var $dataRef = {
      $ref: "https://raw.githubusercontent.com/ajv-validator/ajv/master/lib/refs/data.json#"
    };
    function schemaOrData(schema) {
      return { anyOf: [schema, $dataRef] };
    }
  }
});

// node_modules/ajv/dist/vocabularies/core/id.js
var require_id = __commonJS({
  "node_modules/ajv/dist/vocabularies/core/id.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var def = {
      keyword: "id",
      code() {
        throw new Error('NOT SUPPORTED: keyword "id", use "$id" for schema ID');
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/core/ref.js
var require_ref = __commonJS({
  "node_modules/ajv/dist/vocabularies/core/ref.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.callRef = exports.getValidate = void 0;
    var ref_error_1 = require_ref_error();
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var compile_1 = require_compile();
    var util_1 = require_util();
    var def = {
      keyword: "$ref",
      schemaType: "string",
      code(cxt) {
        const { gen, schema: $ref, it } = cxt;
        const { baseId, schemaEnv: env, validateName, opts, self } = it;
        const { root: root5 } = env;
        if (($ref === "#" || $ref === "#/") && baseId === root5.baseId)
          return callRootRef();
        const schOrEnv = compile_1.resolveRef.call(self, root5, baseId, $ref);
        if (schOrEnv === void 0)
          throw new ref_error_1.default(it.opts.uriResolver, baseId, $ref);
        if (schOrEnv instanceof compile_1.SchemaEnv)
          return callValidate(schOrEnv);
        return inlineRefSchema(schOrEnv);
        function callRootRef() {
          if (env === root5)
            return callRef(cxt, validateName, env, env.$async);
          const rootName = gen.scopeValue("root", { ref: root5 });
          return callRef(cxt, (0, codegen_1._)`${rootName}.validate`, root5, root5.$async);
        }
        function callValidate(sch) {
          const v = getValidate(cxt, sch);
          callRef(cxt, v, sch, sch.$async);
        }
        function inlineRefSchema(sch) {
          const schName = gen.scopeValue("schema", opts.code.source === true ? { ref: sch, code: (0, codegen_1.stringify)(sch) } : { ref: sch });
          const valid = gen.name("valid");
          const schCxt = cxt.subschema({
            schema: sch,
            dataTypes: [],
            schemaPath: codegen_1.nil,
            topSchemaRef: schName,
            errSchemaPath: $ref
          }, valid);
          cxt.mergeEvaluated(schCxt);
          cxt.ok(valid);
        }
      }
    };
    function getValidate(cxt, sch) {
      const { gen } = cxt;
      return sch.validate ? gen.scopeValue("validate", { ref: sch.validate }) : (0, codegen_1._)`${gen.scopeValue("wrapper", { ref: sch })}.validate`;
    }
    exports.getValidate = getValidate;
    function callRef(cxt, v, sch, $async) {
      const { gen, it } = cxt;
      const { allErrors, schemaEnv: env, opts } = it;
      const passCxt = opts.passContext ? names_1.default.this : codegen_1.nil;
      if ($async)
        callAsyncRef();
      else
        callSyncRef();
      function callAsyncRef() {
        if (!env.$async)
          throw new Error("async schema referenced by sync schema");
        const valid = gen.let("valid");
        gen.try(() => {
          gen.code((0, codegen_1._)`await ${(0, code_1.callValidateCode)(cxt, v, passCxt)}`);
          addEvaluatedFrom(v);
          if (!allErrors)
            gen.assign(valid, true);
        }, (e) => {
          gen.if((0, codegen_1._)`!(${e} instanceof ${it.ValidationError})`, () => gen.throw(e));
          addErrorsFrom(e);
          if (!allErrors)
            gen.assign(valid, false);
        });
        cxt.ok(valid);
      }
      function callSyncRef() {
        cxt.result((0, code_1.callValidateCode)(cxt, v, passCxt), () => addEvaluatedFrom(v), () => addErrorsFrom(v));
      }
      function addErrorsFrom(source2) {
        const errs = (0, codegen_1._)`${source2}.errors`;
        gen.assign(names_1.default.vErrors, (0, codegen_1._)`${names_1.default.vErrors} === null ? ${errs} : ${names_1.default.vErrors}.concat(${errs})`);
        gen.assign(names_1.default.errors, (0, codegen_1._)`${names_1.default.vErrors}.length`);
      }
      function addEvaluatedFrom(source2) {
        var _a;
        if (!it.opts.unevaluated)
          return;
        const schEvaluated = (_a = sch === null || sch === void 0 ? void 0 : sch.validate) === null || _a === void 0 ? void 0 : _a.evaluated;
        if (it.props !== true) {
          if (schEvaluated && !schEvaluated.dynamicProps) {
            if (schEvaluated.props !== void 0) {
              it.props = util_1.mergeEvaluated.props(gen, schEvaluated.props, it.props);
            }
          } else {
            const props = gen.var("props", (0, codegen_1._)`${source2}.evaluated.props`);
            it.props = util_1.mergeEvaluated.props(gen, props, it.props, codegen_1.Name);
          }
        }
        if (it.items !== true) {
          if (schEvaluated && !schEvaluated.dynamicItems) {
            if (schEvaluated.items !== void 0) {
              it.items = util_1.mergeEvaluated.items(gen, schEvaluated.items, it.items);
            }
          } else {
            const items = gen.var("items", (0, codegen_1._)`${source2}.evaluated.items`);
            it.items = util_1.mergeEvaluated.items(gen, items, it.items, codegen_1.Name);
          }
        }
      }
    }
    exports.callRef = callRef;
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/core/index.js
var require_core2 = __commonJS({
  "node_modules/ajv/dist/vocabularies/core/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var id_1 = require_id();
    var ref_1 = require_ref();
    var core = [
      "$schema",
      "$id",
      "$defs",
      "$vocabulary",
      { keyword: "$comment" },
      "definitions",
      id_1.default,
      ref_1.default
    ];
    exports.default = core;
  }
});

// node_modules/ajv/dist/vocabularies/validation/limitNumber.js
var require_limitNumber = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/limitNumber.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var ops = codegen_1.operators;
    var KWDs = {
      maximum: { okStr: "<=", ok: ops.LTE, fail: ops.GT },
      minimum: { okStr: ">=", ok: ops.GTE, fail: ops.LT },
      exclusiveMaximum: { okStr: "<", ok: ops.LT, fail: ops.GTE },
      exclusiveMinimum: { okStr: ">", ok: ops.GT, fail: ops.LTE }
    };
    var error = {
      message: ({ keyword, schemaCode }) => (0, codegen_1.str)`must be ${KWDs[keyword].okStr} ${schemaCode}`,
      params: ({ keyword, schemaCode }) => (0, codegen_1._)`{comparison: ${KWDs[keyword].okStr}, limit: ${schemaCode}}`
    };
    var def = {
      keyword: Object.keys(KWDs),
      type: "number",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { keyword, data, schemaCode } = cxt;
        cxt.fail$data((0, codegen_1._)`${data} ${KWDs[keyword].fail} ${schemaCode} || isNaN(${data})`);
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/multipleOf.js
var require_multipleOf = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/multipleOf.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var error = {
      message: ({ schemaCode }) => (0, codegen_1.str)`must be multiple of ${schemaCode}`,
      params: ({ schemaCode }) => (0, codegen_1._)`{multipleOf: ${schemaCode}}`
    };
    var def = {
      keyword: "multipleOf",
      type: "number",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, schemaCode, it } = cxt;
        const prec = it.opts.multipleOfPrecision;
        const res = gen.let("res");
        const invalid = prec ? (0, codegen_1._)`Math.abs(Math.round(${res}) - ${res}) > 1e-${prec}` : (0, codegen_1._)`${res} !== parseInt(${res})`;
        cxt.fail$data((0, codegen_1._)`(${schemaCode} === 0 || (${res} = ${data}/${schemaCode}, ${invalid}))`);
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/runtime/ucs2length.js
var require_ucs2length = __commonJS({
  "node_modules/ajv/dist/runtime/ucs2length.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    function ucs2length(str) {
      const len = str.length;
      let length = 0;
      let pos = 0;
      let value;
      while (pos < len) {
        length++;
        value = str.charCodeAt(pos++);
        if (value >= 55296 && value <= 56319 && pos < len) {
          value = str.charCodeAt(pos);
          if ((value & 64512) === 56320)
            pos++;
        }
      }
      return length;
    }
    exports.default = ucs2length;
    ucs2length.code = 'require("ajv/dist/runtime/ucs2length").default';
  }
});

// node_modules/ajv/dist/vocabularies/validation/limitLength.js
var require_limitLength = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/limitLength.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var ucs2length_1 = require_ucs2length();
    var error = {
      message({ keyword, schemaCode }) {
        const comp = keyword === "maxLength" ? "more" : "fewer";
        return (0, codegen_1.str)`must NOT have ${comp} than ${schemaCode} characters`;
      },
      params: ({ schemaCode }) => (0, codegen_1._)`{limit: ${schemaCode}}`
    };
    var def = {
      keyword: ["maxLength", "minLength"],
      type: "string",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { keyword, data, schemaCode, it } = cxt;
        const op = keyword === "maxLength" ? codegen_1.operators.GT : codegen_1.operators.LT;
        const len = it.opts.unicode === false ? (0, codegen_1._)`${data}.length` : (0, codegen_1._)`${(0, util_1.useFunc)(cxt.gen, ucs2length_1.default)}(${data})`;
        cxt.fail$data((0, codegen_1._)`${len} ${op} ${schemaCode}`);
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/pattern.js
var require_pattern = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/pattern.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var util_1 = require_util();
    var codegen_1 = require_codegen();
    var error = {
      message: ({ schemaCode }) => (0, codegen_1.str)`must match pattern "${schemaCode}"`,
      params: ({ schemaCode }) => (0, codegen_1._)`{pattern: ${schemaCode}}`
    };
    var def = {
      keyword: "pattern",
      type: "string",
      schemaType: "string",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, $data, schema, schemaCode, it } = cxt;
        const u = it.opts.unicodeRegExp ? "u" : "";
        if ($data) {
          const { regExp } = it.opts.code;
          const regExpCode = regExp.code === "new RegExp" ? (0, codegen_1._)`new RegExp` : (0, util_1.useFunc)(gen, regExp);
          const valid = gen.let("valid");
          gen.try(() => gen.assign(valid, (0, codegen_1._)`${regExpCode}(${schemaCode}, ${u}).test(${data})`), () => gen.assign(valid, false));
          cxt.fail$data((0, codegen_1._)`!${valid}`);
        } else {
          const regExp = (0, code_1.usePattern)(cxt, schema);
          cxt.fail$data((0, codegen_1._)`!${regExp}.test(${data})`);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/limitProperties.js
var require_limitProperties = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/limitProperties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var error = {
      message({ keyword, schemaCode }) {
        const comp = keyword === "maxProperties" ? "more" : "fewer";
        return (0, codegen_1.str)`must NOT have ${comp} than ${schemaCode} properties`;
      },
      params: ({ schemaCode }) => (0, codegen_1._)`{limit: ${schemaCode}}`
    };
    var def = {
      keyword: ["maxProperties", "minProperties"],
      type: "object",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { keyword, data, schemaCode } = cxt;
        const op = keyword === "maxProperties" ? codegen_1.operators.GT : codegen_1.operators.LT;
        cxt.fail$data((0, codegen_1._)`Object.keys(${data}).length ${op} ${schemaCode}`);
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/required.js
var require_required = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/required.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params: { missingProperty } }) => (0, codegen_1.str)`must have required property '${missingProperty}'`,
      params: ({ params: { missingProperty } }) => (0, codegen_1._)`{missingProperty: ${missingProperty}}`
    };
    var def = {
      keyword: "required",
      type: "object",
      schemaType: "array",
      $data: true,
      error,
      code(cxt) {
        const { gen, schema, schemaCode, data, $data, it } = cxt;
        const { opts } = it;
        if (!$data && schema.length === 0)
          return;
        const useLoop = schema.length >= opts.loopRequired;
        if (it.allErrors)
          allErrorsMode();
        else
          exitOnErrorMode();
        if (opts.strictRequired) {
          const props = cxt.parentSchema.properties;
          const { definedProperties } = cxt.it;
          for (const requiredKey of schema) {
            if ((props === null || props === void 0 ? void 0 : props[requiredKey]) === void 0 && !definedProperties.has(requiredKey)) {
              const schemaPath = it.schemaEnv.baseId + it.errSchemaPath;
              const msg = `required property "${requiredKey}" is not defined at "${schemaPath}" (strictRequired)`;
              (0, util_1.checkStrictMode)(it, msg, it.opts.strictRequired);
            }
          }
        }
        function allErrorsMode() {
          if (useLoop || $data) {
            cxt.block$data(codegen_1.nil, loopAllRequired);
          } else {
            for (const prop of schema) {
              (0, code_1.checkReportMissingProp)(cxt, prop);
            }
          }
        }
        function exitOnErrorMode() {
          const missing = gen.let("missing");
          if (useLoop || $data) {
            const valid = gen.let("valid", true);
            cxt.block$data(valid, () => loopUntilMissing(missing, valid));
            cxt.ok(valid);
          } else {
            gen.if((0, code_1.checkMissingProp)(cxt, schema, missing));
            (0, code_1.reportMissingProp)(cxt, missing);
            gen.else();
          }
        }
        function loopAllRequired() {
          gen.forOf("prop", schemaCode, (prop) => {
            cxt.setParams({ missingProperty: prop });
            gen.if((0, code_1.noPropertyInData)(gen, data, prop, opts.ownProperties), () => cxt.error());
          });
        }
        function loopUntilMissing(missing, valid) {
          cxt.setParams({ missingProperty: missing });
          gen.forOf(missing, schemaCode, () => {
            gen.assign(valid, (0, code_1.propertyInData)(gen, data, missing, opts.ownProperties));
            gen.if((0, codegen_1.not)(valid), () => {
              cxt.error();
              gen.break();
            });
          }, codegen_1.nil);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/limitItems.js
var require_limitItems = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/limitItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var error = {
      message({ keyword, schemaCode }) {
        const comp = keyword === "maxItems" ? "more" : "fewer";
        return (0, codegen_1.str)`must NOT have ${comp} than ${schemaCode} items`;
      },
      params: ({ schemaCode }) => (0, codegen_1._)`{limit: ${schemaCode}}`
    };
    var def = {
      keyword: ["maxItems", "minItems"],
      type: "array",
      schemaType: "number",
      $data: true,
      error,
      code(cxt) {
        const { keyword, data, schemaCode } = cxt;
        const op = keyword === "maxItems" ? codegen_1.operators.GT : codegen_1.operators.LT;
        cxt.fail$data((0, codegen_1._)`${data}.length ${op} ${schemaCode}`);
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/runtime/equal.js
var require_equal = __commonJS({
  "node_modules/ajv/dist/runtime/equal.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var equal = require_fast_deep_equal();
    equal.code = 'require("ajv/dist/runtime/equal").default';
    exports.default = equal;
  }
});

// node_modules/ajv/dist/vocabularies/validation/uniqueItems.js
var require_uniqueItems = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/uniqueItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var dataType_1 = require_dataType();
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var equal_1 = require_equal();
    var error = {
      message: ({ params: { i, j } }) => (0, codegen_1.str)`must NOT have duplicate items (items ## ${j} and ${i} are identical)`,
      params: ({ params: { i, j } }) => (0, codegen_1._)`{i: ${i}, j: ${j}}`
    };
    var def = {
      keyword: "uniqueItems",
      type: "array",
      schemaType: "boolean",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, $data, schema, parentSchema, schemaCode, it } = cxt;
        if (!$data && !schema)
          return;
        const valid = gen.let("valid");
        const itemTypes = parentSchema.items ? (0, dataType_1.getSchemaTypes)(parentSchema.items) : [];
        cxt.block$data(valid, validateUniqueItems, (0, codegen_1._)`${schemaCode} === false`);
        cxt.ok(valid);
        function validateUniqueItems() {
          const i = gen.let("i", (0, codegen_1._)`${data}.length`);
          const j = gen.let("j");
          cxt.setParams({ i, j });
          gen.assign(valid, true);
          gen.if((0, codegen_1._)`${i} > 1`, () => (canOptimize() ? loopN : loopN2)(i, j));
        }
        function canOptimize() {
          return itemTypes.length > 0 && !itemTypes.some((t) => t === "object" || t === "array");
        }
        function loopN(i, j) {
          const item = gen.name("item");
          const wrongType = (0, dataType_1.checkDataTypes)(itemTypes, item, it.opts.strictNumbers, dataType_1.DataType.Wrong);
          const indices = gen.const("indices", (0, codegen_1._)`{}`);
          gen.for((0, codegen_1._)`;${i}--;`, () => {
            gen.let(item, (0, codegen_1._)`${data}[${i}]`);
            gen.if(wrongType, (0, codegen_1._)`continue`);
            if (itemTypes.length > 1)
              gen.if((0, codegen_1._)`typeof ${item} == "string"`, (0, codegen_1._)`${item} += "_"`);
            gen.if((0, codegen_1._)`typeof ${indices}[${item}] == "number"`, () => {
              gen.assign(j, (0, codegen_1._)`${indices}[${item}]`);
              cxt.error();
              gen.assign(valid, false).break();
            }).code((0, codegen_1._)`${indices}[${item}] = ${i}`);
          });
        }
        function loopN2(i, j) {
          const eql = (0, util_1.useFunc)(gen, equal_1.default);
          const outer = gen.name("outer");
          gen.label(outer).for((0, codegen_1._)`;${i}--;`, () => gen.for((0, codegen_1._)`${j} = ${i}; ${j}--;`, () => gen.if((0, codegen_1._)`${eql}(${data}[${i}], ${data}[${j}])`, () => {
            cxt.error();
            gen.assign(valid, false).break(outer);
          })));
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/const.js
var require_const = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/const.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var equal_1 = require_equal();
    var error = {
      message: "must be equal to constant",
      params: ({ schemaCode }) => (0, codegen_1._)`{allowedValue: ${schemaCode}}`
    };
    var def = {
      keyword: "const",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, $data, schemaCode, schema } = cxt;
        if ($data || schema && typeof schema == "object") {
          cxt.fail$data((0, codegen_1._)`!${(0, util_1.useFunc)(gen, equal_1.default)}(${data}, ${schemaCode})`);
        } else {
          cxt.fail((0, codegen_1._)`${schema} !== ${data}`);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/enum.js
var require_enum = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/enum.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var equal_1 = require_equal();
    var error = {
      message: "must be equal to one of the allowed values",
      params: ({ schemaCode }) => (0, codegen_1._)`{allowedValues: ${schemaCode}}`
    };
    var def = {
      keyword: "enum",
      schemaType: "array",
      $data: true,
      error,
      code(cxt) {
        const { gen, data, $data, schema, schemaCode, it } = cxt;
        if (!$data && schema.length === 0)
          throw new Error("enum must have non-empty array");
        const useLoop = schema.length >= it.opts.loopEnum;
        let eql;
        const getEql = () => eql !== null && eql !== void 0 ? eql : eql = (0, util_1.useFunc)(gen, equal_1.default);
        let valid;
        if (useLoop || $data) {
          valid = gen.let("valid");
          cxt.block$data(valid, loopEnum);
        } else {
          if (!Array.isArray(schema))
            throw new Error("ajv implementation error");
          const vSchema = gen.const("vSchema", schemaCode);
          valid = (0, codegen_1.or)(...schema.map((_x, i) => equalCode(vSchema, i)));
        }
        cxt.pass(valid);
        function loopEnum() {
          gen.assign(valid, false);
          gen.forOf("v", schemaCode, (v) => gen.if((0, codegen_1._)`${getEql()}(${data}, ${v})`, () => gen.assign(valid, true).break()));
        }
        function equalCode(vSchema, i) {
          const sch = schema[i];
          return typeof sch === "object" && sch !== null ? (0, codegen_1._)`${getEql()}(${data}, ${vSchema}[${i}])` : (0, codegen_1._)`${data} === ${sch}`;
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/validation/index.js
var require_validation = __commonJS({
  "node_modules/ajv/dist/vocabularies/validation/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var limitNumber_1 = require_limitNumber();
    var multipleOf_1 = require_multipleOf();
    var limitLength_1 = require_limitLength();
    var pattern_1 = require_pattern();
    var limitProperties_1 = require_limitProperties();
    var required_1 = require_required();
    var limitItems_1 = require_limitItems();
    var uniqueItems_1 = require_uniqueItems();
    var const_1 = require_const();
    var enum_1 = require_enum();
    var validation = [
      // number
      limitNumber_1.default,
      multipleOf_1.default,
      // string
      limitLength_1.default,
      pattern_1.default,
      // object
      limitProperties_1.default,
      required_1.default,
      // array
      limitItems_1.default,
      uniqueItems_1.default,
      // any
      { keyword: "type", schemaType: ["string", "array"] },
      { keyword: "nullable", schemaType: "boolean" },
      const_1.default,
      enum_1.default
    ];
    exports.default = validation;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/additionalItems.js
var require_additionalItems = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/additionalItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateAdditionalItems = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params: { len } }) => (0, codegen_1.str)`must NOT have more than ${len} items`,
      params: ({ params: { len } }) => (0, codegen_1._)`{limit: ${len}}`
    };
    var def = {
      keyword: "additionalItems",
      type: "array",
      schemaType: ["boolean", "object"],
      before: "uniqueItems",
      error,
      code(cxt) {
        const { parentSchema, it } = cxt;
        const { items } = parentSchema;
        if (!Array.isArray(items)) {
          (0, util_1.checkStrictMode)(it, '"additionalItems" is ignored when "items" is not an array of schemas');
          return;
        }
        validateAdditionalItems(cxt, items);
      }
    };
    function validateAdditionalItems(cxt, items) {
      const { gen, schema, data, keyword, it } = cxt;
      it.items = true;
      const len = gen.const("len", (0, codegen_1._)`${data}.length`);
      if (schema === false) {
        cxt.setParams({ len: items.length });
        cxt.pass((0, codegen_1._)`${len} <= ${items.length}`);
      } else if (typeof schema == "object" && !(0, util_1.alwaysValidSchema)(it, schema)) {
        const valid = gen.var("valid", (0, codegen_1._)`${len} <= ${items.length}`);
        gen.if((0, codegen_1.not)(valid), () => validateItems(valid));
        cxt.ok(valid);
      }
      function validateItems(valid) {
        gen.forRange("i", items.length, len, (i) => {
          cxt.subschema({ keyword, dataProp: i, dataPropType: util_1.Type.Num }, valid);
          if (!it.allErrors)
            gen.if((0, codegen_1.not)(valid), () => gen.break());
        });
      }
    }
    exports.validateAdditionalItems = validateAdditionalItems;
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/items.js
var require_items = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/items.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateTuple = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var code_1 = require_code2();
    var def = {
      keyword: "items",
      type: "array",
      schemaType: ["object", "array", "boolean"],
      before: "uniqueItems",
      code(cxt) {
        const { schema, it } = cxt;
        if (Array.isArray(schema))
          return validateTuple(cxt, "additionalItems", schema);
        it.items = true;
        if ((0, util_1.alwaysValidSchema)(it, schema))
          return;
        cxt.ok((0, code_1.validateArray)(cxt));
      }
    };
    function validateTuple(cxt, extraItems, schArr = cxt.schema) {
      const { gen, parentSchema, data, keyword, it } = cxt;
      checkStrictTuple(parentSchema);
      if (it.opts.unevaluated && schArr.length && it.items !== true) {
        it.items = util_1.mergeEvaluated.items(gen, schArr.length, it.items);
      }
      const valid = gen.name("valid");
      const len = gen.const("len", (0, codegen_1._)`${data}.length`);
      schArr.forEach((sch, i) => {
        if ((0, util_1.alwaysValidSchema)(it, sch))
          return;
        gen.if((0, codegen_1._)`${len} > ${i}`, () => cxt.subschema({
          keyword,
          schemaProp: i,
          dataProp: i
        }, valid));
        cxt.ok(valid);
      });
      function checkStrictTuple(sch) {
        const { opts, errSchemaPath } = it;
        const l = schArr.length;
        const fullTuple = l === sch.minItems && (l === sch.maxItems || sch[extraItems] === false);
        if (opts.strictTuples && !fullTuple) {
          const msg = `"${keyword}" is ${l}-tuple, but minItems or maxItems/${extraItems} are not specified or different at path "${errSchemaPath}"`;
          (0, util_1.checkStrictMode)(it, msg, opts.strictTuples);
        }
      }
    }
    exports.validateTuple = validateTuple;
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/prefixItems.js
var require_prefixItems = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/prefixItems.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var items_1 = require_items();
    var def = {
      keyword: "prefixItems",
      type: "array",
      schemaType: ["array"],
      before: "uniqueItems",
      code: (cxt) => (0, items_1.validateTuple)(cxt, "items")
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/items2020.js
var require_items2020 = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/items2020.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var code_1 = require_code2();
    var additionalItems_1 = require_additionalItems();
    var error = {
      message: ({ params: { len } }) => (0, codegen_1.str)`must NOT have more than ${len} items`,
      params: ({ params: { len } }) => (0, codegen_1._)`{limit: ${len}}`
    };
    var def = {
      keyword: "items",
      type: "array",
      schemaType: ["object", "boolean"],
      before: "uniqueItems",
      error,
      code(cxt) {
        const { schema, parentSchema, it } = cxt;
        const { prefixItems } = parentSchema;
        it.items = true;
        if ((0, util_1.alwaysValidSchema)(it, schema))
          return;
        if (prefixItems)
          (0, additionalItems_1.validateAdditionalItems)(cxt, prefixItems);
        else
          cxt.ok((0, code_1.validateArray)(cxt));
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/contains.js
var require_contains = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/contains.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params: { min, max } }) => max === void 0 ? (0, codegen_1.str)`must contain at least ${min} valid item(s)` : (0, codegen_1.str)`must contain at least ${min} and no more than ${max} valid item(s)`,
      params: ({ params: { min, max } }) => max === void 0 ? (0, codegen_1._)`{minContains: ${min}}` : (0, codegen_1._)`{minContains: ${min}, maxContains: ${max}}`
    };
    var def = {
      keyword: "contains",
      type: "array",
      schemaType: ["object", "boolean"],
      before: "uniqueItems",
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, schema, parentSchema, data, it } = cxt;
        let min;
        let max;
        const { minContains, maxContains } = parentSchema;
        if (it.opts.next) {
          min = minContains === void 0 ? 1 : minContains;
          max = maxContains;
        } else {
          min = 1;
        }
        const len = gen.const("len", (0, codegen_1._)`${data}.length`);
        cxt.setParams({ min, max });
        if (max === void 0 && min === 0) {
          (0, util_1.checkStrictMode)(it, `"minContains" == 0 without "maxContains": "contains" keyword ignored`);
          return;
        }
        if (max !== void 0 && min > max) {
          (0, util_1.checkStrictMode)(it, `"minContains" > "maxContains" is always invalid`);
          cxt.fail();
          return;
        }
        if ((0, util_1.alwaysValidSchema)(it, schema)) {
          let cond = (0, codegen_1._)`${len} >= ${min}`;
          if (max !== void 0)
            cond = (0, codegen_1._)`${cond} && ${len} <= ${max}`;
          cxt.pass(cond);
          return;
        }
        it.items = true;
        const valid = gen.name("valid");
        if (max === void 0 && min === 1) {
          validateItems(valid, () => gen.if(valid, () => gen.break()));
        } else if (min === 0) {
          gen.let(valid, true);
          if (max !== void 0)
            gen.if((0, codegen_1._)`${data}.length > 0`, validateItemsWithCount);
        } else {
          gen.let(valid, false);
          validateItemsWithCount();
        }
        cxt.result(valid, () => cxt.reset());
        function validateItemsWithCount() {
          const schValid = gen.name("_valid");
          const count = gen.let("count", 0);
          validateItems(schValid, () => gen.if(schValid, () => checkLimits(count)));
        }
        function validateItems(_valid, block) {
          gen.forRange("i", 0, len, (i) => {
            cxt.subschema({
              keyword: "contains",
              dataProp: i,
              dataPropType: util_1.Type.Num,
              compositeRule: true
            }, _valid);
            block();
          });
        }
        function checkLimits(count) {
          gen.code((0, codegen_1._)`${count}++`);
          if (max === void 0) {
            gen.if((0, codegen_1._)`${count} >= ${min}`, () => gen.assign(valid, true).break());
          } else {
            gen.if((0, codegen_1._)`${count} > ${max}`, () => gen.assign(valid, false).break());
            if (min === 1)
              gen.assign(valid, true);
            else
              gen.if((0, codegen_1._)`${count} >= ${min}`, () => gen.assign(valid, true));
          }
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/dependencies.js
var require_dependencies = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/dependencies.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.validateSchemaDeps = exports.validatePropertyDeps = exports.error = void 0;
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var code_1 = require_code2();
    exports.error = {
      message: ({ params: { property, depsCount, deps } }) => {
        const property_ies = depsCount === 1 ? "property" : "properties";
        return (0, codegen_1.str)`must have ${property_ies} ${deps} when property ${property} is present`;
      },
      params: ({ params: { property, depsCount, deps, missingProperty } }) => (0, codegen_1._)`{property: ${property},
    missingProperty: ${missingProperty},
    depsCount: ${depsCount},
    deps: ${deps}}`
      // TODO change to reference
    };
    var def = {
      keyword: "dependencies",
      type: "object",
      schemaType: "object",
      error: exports.error,
      code(cxt) {
        const [propDeps, schDeps] = splitDependencies(cxt);
        validatePropertyDeps(cxt, propDeps);
        validateSchemaDeps(cxt, schDeps);
      }
    };
    function splitDependencies({ schema }) {
      const propertyDeps = {};
      const schemaDeps = {};
      for (const key in schema) {
        if (key === "__proto__")
          continue;
        const deps = Array.isArray(schema[key]) ? propertyDeps : schemaDeps;
        deps[key] = schema[key];
      }
      return [propertyDeps, schemaDeps];
    }
    function validatePropertyDeps(cxt, propertyDeps = cxt.schema) {
      const { gen, data, it } = cxt;
      if (Object.keys(propertyDeps).length === 0)
        return;
      const missing = gen.let("missing");
      for (const prop in propertyDeps) {
        const deps = propertyDeps[prop];
        if (deps.length === 0)
          continue;
        const hasProperty = (0, code_1.propertyInData)(gen, data, prop, it.opts.ownProperties);
        cxt.setParams({
          property: prop,
          depsCount: deps.length,
          deps: deps.join(", ")
        });
        if (it.allErrors) {
          gen.if(hasProperty, () => {
            for (const depProp of deps) {
              (0, code_1.checkReportMissingProp)(cxt, depProp);
            }
          });
        } else {
          gen.if((0, codegen_1._)`${hasProperty} && (${(0, code_1.checkMissingProp)(cxt, deps, missing)})`);
          (0, code_1.reportMissingProp)(cxt, missing);
          gen.else();
        }
      }
    }
    exports.validatePropertyDeps = validatePropertyDeps;
    function validateSchemaDeps(cxt, schemaDeps = cxt.schema) {
      const { gen, data, keyword, it } = cxt;
      const valid = gen.name("valid");
      for (const prop in schemaDeps) {
        if ((0, util_1.alwaysValidSchema)(it, schemaDeps[prop]))
          continue;
        gen.if(
          (0, code_1.propertyInData)(gen, data, prop, it.opts.ownProperties),
          () => {
            const schCxt = cxt.subschema({ keyword, schemaProp: prop }, valid);
            cxt.mergeValidEvaluated(schCxt, valid);
          },
          () => gen.var(valid, true)
          // TODO var
        );
        cxt.ok(valid);
      }
    }
    exports.validateSchemaDeps = validateSchemaDeps;
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/propertyNames.js
var require_propertyNames = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/propertyNames.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: "property name must be valid",
      params: ({ params: params3 }) => (0, codegen_1._)`{propertyName: ${params3.propertyName}}`
    };
    var def = {
      keyword: "propertyNames",
      type: "object",
      schemaType: ["object", "boolean"],
      error,
      code(cxt) {
        const { gen, schema, data, it } = cxt;
        if ((0, util_1.alwaysValidSchema)(it, schema))
          return;
        const valid = gen.name("valid");
        gen.forIn("key", data, (key) => {
          cxt.setParams({ propertyName: key });
          cxt.subschema({
            keyword: "propertyNames",
            data: key,
            dataTypes: ["string"],
            propertyName: key,
            compositeRule: true
          }, valid);
          gen.if((0, codegen_1.not)(valid), () => {
            cxt.error(true);
            if (!it.allErrors)
              gen.break();
          });
        });
        cxt.ok(valid);
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/additionalProperties.js
var require_additionalProperties = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/additionalProperties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var names_1 = require_names();
    var util_1 = require_util();
    var error = {
      message: "must NOT have additional properties",
      params: ({ params: params3 }) => (0, codegen_1._)`{additionalProperty: ${params3.additionalProperty}}`
    };
    var def = {
      keyword: "additionalProperties",
      type: ["object"],
      schemaType: ["boolean", "object"],
      allowUndefined: true,
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, schema, parentSchema, data, errsCount, it } = cxt;
        if (!errsCount)
          throw new Error("ajv implementation error");
        const { allErrors, opts } = it;
        it.props = true;
        if (opts.removeAdditional !== "all" && (0, util_1.alwaysValidSchema)(it, schema))
          return;
        const props = (0, code_1.allSchemaProperties)(parentSchema.properties);
        const patProps = (0, code_1.allSchemaProperties)(parentSchema.patternProperties);
        checkAdditionalProperties();
        cxt.ok((0, codegen_1._)`${errsCount} === ${names_1.default.errors}`);
        function checkAdditionalProperties() {
          gen.forIn("key", data, (key) => {
            if (!props.length && !patProps.length)
              additionalPropertyCode(key);
            else
              gen.if(isAdditional(key), () => additionalPropertyCode(key));
          });
        }
        function isAdditional(key) {
          let definedProp;
          if (props.length > 8) {
            const propsSchema = (0, util_1.schemaRefOrVal)(it, parentSchema.properties, "properties");
            definedProp = (0, code_1.isOwnProperty)(gen, propsSchema, key);
          } else if (props.length) {
            definedProp = (0, codegen_1.or)(...props.map((p) => (0, codegen_1._)`${key} === ${p}`));
          } else {
            definedProp = codegen_1.nil;
          }
          if (patProps.length) {
            definedProp = (0, codegen_1.or)(definedProp, ...patProps.map((p) => (0, codegen_1._)`${(0, code_1.usePattern)(cxt, p)}.test(${key})`));
          }
          return (0, codegen_1.not)(definedProp);
        }
        function deleteAdditional(key) {
          gen.code((0, codegen_1._)`delete ${data}[${key}]`);
        }
        function additionalPropertyCode(key) {
          if (opts.removeAdditional === "all" || opts.removeAdditional && schema === false) {
            deleteAdditional(key);
            return;
          }
          if (schema === false) {
            cxt.setParams({ additionalProperty: key });
            cxt.error();
            if (!allErrors)
              gen.break();
            return;
          }
          if (typeof schema == "object" && !(0, util_1.alwaysValidSchema)(it, schema)) {
            const valid = gen.name("valid");
            if (opts.removeAdditional === "failing") {
              applyAdditionalSchema(key, valid, false);
              gen.if((0, codegen_1.not)(valid), () => {
                cxt.reset();
                deleteAdditional(key);
              });
            } else {
              applyAdditionalSchema(key, valid);
              if (!allErrors)
                gen.if((0, codegen_1.not)(valid), () => gen.break());
            }
          }
        }
        function applyAdditionalSchema(key, valid, errors) {
          const subschema = {
            keyword: "additionalProperties",
            dataProp: key,
            dataPropType: util_1.Type.Str
          };
          if (errors === false) {
            Object.assign(subschema, {
              compositeRule: true,
              createErrors: false,
              allErrors: false
            });
          }
          cxt.subschema(subschema, valid);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/properties.js
var require_properties = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/properties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var validate_1 = require_validate();
    var code_1 = require_code2();
    var util_1 = require_util();
    var additionalProperties_1 = require_additionalProperties();
    var def = {
      keyword: "properties",
      type: "object",
      schemaType: "object",
      code(cxt) {
        const { gen, schema, parentSchema, data, it } = cxt;
        if (it.opts.removeAdditional === "all" && parentSchema.additionalProperties === void 0) {
          additionalProperties_1.default.code(new validate_1.KeywordCxt(it, additionalProperties_1.default, "additionalProperties"));
        }
        const allProps = (0, code_1.allSchemaProperties)(schema);
        for (const prop of allProps) {
          it.definedProperties.add(prop);
        }
        if (it.opts.unevaluated && allProps.length && it.props !== true) {
          it.props = util_1.mergeEvaluated.props(gen, (0, util_1.toHash)(allProps), it.props);
        }
        const properties = allProps.filter((p) => !(0, util_1.alwaysValidSchema)(it, schema[p]));
        if (properties.length === 0)
          return;
        const valid = gen.name("valid");
        for (const prop of properties) {
          if (hasDefault(prop)) {
            applyPropertySchema(prop);
          } else {
            gen.if((0, code_1.propertyInData)(gen, data, prop, it.opts.ownProperties));
            applyPropertySchema(prop);
            if (!it.allErrors)
              gen.else().var(valid, true);
            gen.endIf();
          }
          cxt.it.definedProperties.add(prop);
          cxt.ok(valid);
        }
        function hasDefault(prop) {
          return it.opts.useDefaults && !it.compositeRule && schema[prop].default !== void 0;
        }
        function applyPropertySchema(prop) {
          cxt.subschema({
            keyword: "properties",
            schemaProp: prop,
            dataProp: prop
          }, valid);
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/patternProperties.js
var require_patternProperties = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/patternProperties.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var util_2 = require_util();
    var def = {
      keyword: "patternProperties",
      type: "object",
      schemaType: "object",
      code(cxt) {
        const { gen, schema, data, parentSchema, it } = cxt;
        const { opts } = it;
        const patterns2 = (0, code_1.allSchemaProperties)(schema);
        const alwaysValidPatterns = patterns2.filter((p) => (0, util_1.alwaysValidSchema)(it, schema[p]));
        if (patterns2.length === 0 || alwaysValidPatterns.length === patterns2.length && (!it.opts.unevaluated || it.props === true)) {
          return;
        }
        const checkProperties = opts.strictSchema && !opts.allowMatchingProperties && parentSchema.properties;
        const valid = gen.name("valid");
        if (it.props !== true && !(it.props instanceof codegen_1.Name)) {
          it.props = (0, util_2.evaluatedPropsToName)(gen, it.props);
        }
        const { props } = it;
        validatePatternProperties();
        function validatePatternProperties() {
          for (const pat of patterns2) {
            if (checkProperties)
              checkMatchingProperties(pat);
            if (it.allErrors) {
              validateProperties(pat);
            } else {
              gen.var(valid, true);
              validateProperties(pat);
              gen.if(valid);
            }
          }
        }
        function checkMatchingProperties(pat) {
          for (const prop in checkProperties) {
            if (new RegExp(pat).test(prop)) {
              (0, util_1.checkStrictMode)(it, `property ${prop} matches pattern ${pat} (use allowMatchingProperties)`);
            }
          }
        }
        function validateProperties(pat) {
          gen.forIn("key", data, (key) => {
            gen.if((0, codegen_1._)`${(0, code_1.usePattern)(cxt, pat)}.test(${key})`, () => {
              const alwaysValid = alwaysValidPatterns.includes(pat);
              if (!alwaysValid) {
                cxt.subschema({
                  keyword: "patternProperties",
                  schemaProp: pat,
                  dataProp: key,
                  dataPropType: util_2.Type.Str
                }, valid);
              }
              if (it.opts.unevaluated && props !== true) {
                gen.assign((0, codegen_1._)`${props}[${key}]`, true);
              } else if (!alwaysValid && !it.allErrors) {
                gen.if((0, codegen_1.not)(valid), () => gen.break());
              }
            });
          });
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/not.js
var require_not = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/not.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var util_1 = require_util();
    var def = {
      keyword: "not",
      schemaType: ["object", "boolean"],
      trackErrors: true,
      code(cxt) {
        const { gen, schema, it } = cxt;
        if ((0, util_1.alwaysValidSchema)(it, schema)) {
          cxt.fail();
          return;
        }
        const valid = gen.name("valid");
        cxt.subschema({
          keyword: "not",
          compositeRule: true,
          createErrors: false,
          allErrors: false
        }, valid);
        cxt.failResult(valid, () => cxt.reset(), () => cxt.error());
      },
      error: { message: "must NOT be valid" }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/anyOf.js
var require_anyOf = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/anyOf.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var code_1 = require_code2();
    var def = {
      keyword: "anyOf",
      schemaType: "array",
      trackErrors: true,
      code: code_1.validateUnion,
      error: { message: "must match a schema in anyOf" }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/oneOf.js
var require_oneOf = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/oneOf.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: "must match exactly one schema in oneOf",
      params: ({ params: params3 }) => (0, codegen_1._)`{passingSchemas: ${params3.passing}}`
    };
    var def = {
      keyword: "oneOf",
      schemaType: "array",
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, schema, parentSchema, it } = cxt;
        if (!Array.isArray(schema))
          throw new Error("ajv implementation error");
        if (it.opts.discriminator && parentSchema.discriminator)
          return;
        const schArr = schema;
        const valid = gen.let("valid", false);
        const passing = gen.let("passing", null);
        const schValid = gen.name("_valid");
        cxt.setParams({ passing });
        gen.block(validateOneOf);
        cxt.result(valid, () => cxt.reset(), () => cxt.error(true));
        function validateOneOf() {
          schArr.forEach((sch, i) => {
            let schCxt;
            if ((0, util_1.alwaysValidSchema)(it, sch)) {
              gen.var(schValid, true);
            } else {
              schCxt = cxt.subschema({
                keyword: "oneOf",
                schemaProp: i,
                compositeRule: true
              }, schValid);
            }
            if (i > 0) {
              gen.if((0, codegen_1._)`${schValid} && ${valid}`).assign(valid, false).assign(passing, (0, codegen_1._)`[${passing}, ${i}]`).else();
            }
            gen.if(schValid, () => {
              gen.assign(valid, true);
              gen.assign(passing, i);
              if (schCxt)
                cxt.mergeEvaluated(schCxt, codegen_1.Name);
            });
          });
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/allOf.js
var require_allOf = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/allOf.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var util_1 = require_util();
    var def = {
      keyword: "allOf",
      schemaType: "array",
      code(cxt) {
        const { gen, schema, it } = cxt;
        if (!Array.isArray(schema))
          throw new Error("ajv implementation error");
        const valid = gen.name("valid");
        schema.forEach((sch, i) => {
          if ((0, util_1.alwaysValidSchema)(it, sch))
            return;
          const schCxt = cxt.subschema({ keyword: "allOf", schemaProp: i }, valid);
          cxt.ok(valid);
          cxt.mergeEvaluated(schCxt);
        });
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/if.js
var require_if = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/if.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var util_1 = require_util();
    var error = {
      message: ({ params: params3 }) => (0, codegen_1.str)`must match "${params3.ifClause}" schema`,
      params: ({ params: params3 }) => (0, codegen_1._)`{failingKeyword: ${params3.ifClause}}`
    };
    var def = {
      keyword: "if",
      schemaType: ["object", "boolean"],
      trackErrors: true,
      error,
      code(cxt) {
        const { gen, parentSchema, it } = cxt;
        if (parentSchema.then === void 0 && parentSchema.else === void 0) {
          (0, util_1.checkStrictMode)(it, '"if" without "then" and "else" is ignored');
        }
        const hasThen = hasSchema(it, "then");
        const hasElse = hasSchema(it, "else");
        if (!hasThen && !hasElse)
          return;
        const valid = gen.let("valid", true);
        const schValid = gen.name("_valid");
        validateIf();
        cxt.reset();
        if (hasThen && hasElse) {
          const ifClause = gen.let("ifClause");
          cxt.setParams({ ifClause });
          gen.if(schValid, validateClause("then", ifClause), validateClause("else", ifClause));
        } else if (hasThen) {
          gen.if(schValid, validateClause("then"));
        } else {
          gen.if((0, codegen_1.not)(schValid), validateClause("else"));
        }
        cxt.pass(valid, () => cxt.error(true));
        function validateIf() {
          const schCxt = cxt.subschema({
            keyword: "if",
            compositeRule: true,
            createErrors: false,
            allErrors: false
          }, schValid);
          cxt.mergeEvaluated(schCxt);
        }
        function validateClause(keyword, ifClause) {
          return () => {
            const schCxt = cxt.subschema({ keyword }, schValid);
            gen.assign(valid, schValid);
            cxt.mergeValidEvaluated(schCxt, valid);
            if (ifClause)
              gen.assign(ifClause, (0, codegen_1._)`${keyword}`);
            else
              cxt.setParams({ ifClause: keyword });
          };
        }
      }
    };
    function hasSchema(it, keyword) {
      const schema = it.schema[keyword];
      return schema !== void 0 && !(0, util_1.alwaysValidSchema)(it, schema);
    }
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/thenElse.js
var require_thenElse = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/thenElse.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var util_1 = require_util();
    var def = {
      keyword: ["then", "else"],
      schemaType: ["object", "boolean"],
      code({ keyword, parentSchema, it }) {
        if (parentSchema.if === void 0)
          (0, util_1.checkStrictMode)(it, `"${keyword}" without "if" is ignored`);
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/applicator/index.js
var require_applicator = __commonJS({
  "node_modules/ajv/dist/vocabularies/applicator/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var additionalItems_1 = require_additionalItems();
    var prefixItems_1 = require_prefixItems();
    var items_1 = require_items();
    var items2020_1 = require_items2020();
    var contains_1 = require_contains();
    var dependencies_1 = require_dependencies();
    var propertyNames_1 = require_propertyNames();
    var additionalProperties_1 = require_additionalProperties();
    var properties_1 = require_properties();
    var patternProperties_1 = require_patternProperties();
    var not_1 = require_not();
    var anyOf_1 = require_anyOf();
    var oneOf_1 = require_oneOf();
    var allOf_1 = require_allOf();
    var if_1 = require_if();
    var thenElse_1 = require_thenElse();
    function getApplicator(draft2020 = false) {
      const applicator = [
        // any
        not_1.default,
        anyOf_1.default,
        oneOf_1.default,
        allOf_1.default,
        if_1.default,
        thenElse_1.default,
        // object
        propertyNames_1.default,
        additionalProperties_1.default,
        dependencies_1.default,
        properties_1.default,
        patternProperties_1.default
      ];
      if (draft2020)
        applicator.push(prefixItems_1.default, items2020_1.default);
      else
        applicator.push(additionalItems_1.default, items_1.default);
      applicator.push(contains_1.default);
      return applicator;
    }
    exports.default = getApplicator;
  }
});

// node_modules/ajv/dist/vocabularies/format/format.js
var require_format = __commonJS({
  "node_modules/ajv/dist/vocabularies/format/format.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var error = {
      message: ({ schemaCode }) => (0, codegen_1.str)`must match format "${schemaCode}"`,
      params: ({ schemaCode }) => (0, codegen_1._)`{format: ${schemaCode}}`
    };
    var def = {
      keyword: "format",
      type: ["number", "string"],
      schemaType: "string",
      $data: true,
      error,
      code(cxt, ruleType) {
        const { gen, data, $data, schema, schemaCode, it } = cxt;
        const { opts, errSchemaPath, schemaEnv, self } = it;
        if (!opts.validateFormats)
          return;
        if ($data)
          validate$DataFormat();
        else
          validateFormat();
        function validate$DataFormat() {
          const fmts = gen.scopeValue("formats", {
            ref: self.formats,
            code: opts.code.formats
          });
          const fDef = gen.const("fDef", (0, codegen_1._)`${fmts}[${schemaCode}]`);
          const fType = gen.let("fType");
          const format = gen.let("format");
          gen.if((0, codegen_1._)`typeof ${fDef} == "object" && !(${fDef} instanceof RegExp)`, () => gen.assign(fType, (0, codegen_1._)`${fDef}.type || "string"`).assign(format, (0, codegen_1._)`${fDef}.validate`), () => gen.assign(fType, (0, codegen_1._)`"string"`).assign(format, fDef));
          cxt.fail$data((0, codegen_1.or)(unknownFmt(), invalidFmt()));
          function unknownFmt() {
            if (opts.strictSchema === false)
              return codegen_1.nil;
            return (0, codegen_1._)`${schemaCode} && !${format}`;
          }
          function invalidFmt() {
            const callFormat = schemaEnv.$async ? (0, codegen_1._)`(${fDef}.async ? await ${format}(${data}) : ${format}(${data}))` : (0, codegen_1._)`${format}(${data})`;
            const validData = (0, codegen_1._)`(typeof ${format} == "function" ? ${callFormat} : ${format}.test(${data}))`;
            return (0, codegen_1._)`${format} && ${format} !== true && ${fType} === ${ruleType} && !${validData}`;
          }
        }
        function validateFormat() {
          const formatDef = self.formats[schema];
          if (!formatDef) {
            unknownFormat();
            return;
          }
          if (formatDef === true)
            return;
          const [fmtType, format, fmtRef] = getFormat(formatDef);
          if (fmtType === ruleType)
            cxt.pass(validCondition());
          function unknownFormat() {
            if (opts.strictSchema === false) {
              self.logger.warn(unknownMsg());
              return;
            }
            throw new Error(unknownMsg());
            function unknownMsg() {
              return `unknown format "${schema}" ignored in schema at path "${errSchemaPath}"`;
            }
          }
          function getFormat(fmtDef) {
            const code2 = fmtDef instanceof RegExp ? (0, codegen_1.regexpCode)(fmtDef) : opts.code.formats ? (0, codegen_1._)`${opts.code.formats}${(0, codegen_1.getProperty)(schema)}` : void 0;
            const fmt = gen.scopeValue("formats", { key: schema, ref: fmtDef, code: code2 });
            if (typeof fmtDef == "object" && !(fmtDef instanceof RegExp)) {
              return [fmtDef.type || "string", fmtDef.validate, (0, codegen_1._)`${fmt}.validate`];
            }
            return ["string", fmtDef, fmt];
          }
          function validCondition() {
            if (typeof formatDef == "object" && !(formatDef instanceof RegExp) && formatDef.async) {
              if (!schemaEnv.$async)
                throw new Error("async format in sync schema");
              return (0, codegen_1._)`await ${fmtRef}(${data})`;
            }
            return typeof format == "function" ? (0, codegen_1._)`${fmtRef}(${data})` : (0, codegen_1._)`${fmtRef}.test(${data})`;
          }
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/vocabularies/format/index.js
var require_format2 = __commonJS({
  "node_modules/ajv/dist/vocabularies/format/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var format_1 = require_format();
    var format = [format_1.default];
    exports.default = format;
  }
});

// node_modules/ajv/dist/vocabularies/metadata.js
var require_metadata = __commonJS({
  "node_modules/ajv/dist/vocabularies/metadata.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.contentVocabulary = exports.metadataVocabulary = void 0;
    exports.metadataVocabulary = [
      "title",
      "description",
      "default",
      "deprecated",
      "readOnly",
      "writeOnly",
      "examples"
    ];
    exports.contentVocabulary = [
      "contentMediaType",
      "contentEncoding",
      "contentSchema"
    ];
  }
});

// node_modules/ajv/dist/vocabularies/draft7.js
var require_draft7 = __commonJS({
  "node_modules/ajv/dist/vocabularies/draft7.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var core_1 = require_core2();
    var validation_1 = require_validation();
    var applicator_1 = require_applicator();
    var format_1 = require_format2();
    var metadata_1 = require_metadata();
    var draft7Vocabularies = [
      core_1.default,
      validation_1.default,
      (0, applicator_1.default)(),
      format_1.default,
      metadata_1.metadataVocabulary,
      metadata_1.contentVocabulary
    ];
    exports.default = draft7Vocabularies;
  }
});

// node_modules/ajv/dist/vocabularies/discriminator/types.js
var require_types = __commonJS({
  "node_modules/ajv/dist/vocabularies/discriminator/types.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.DiscrError = void 0;
    var DiscrError;
    (function(DiscrError2) {
      DiscrError2["Tag"] = "tag";
      DiscrError2["Mapping"] = "mapping";
    })(DiscrError || (exports.DiscrError = DiscrError = {}));
  }
});

// node_modules/ajv/dist/vocabularies/discriminator/index.js
var require_discriminator = __commonJS({
  "node_modules/ajv/dist/vocabularies/discriminator/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var codegen_1 = require_codegen();
    var types_1 = require_types();
    var compile_1 = require_compile();
    var ref_error_1 = require_ref_error();
    var util_1 = require_util();
    var error = {
      message: ({ params: { discrError, tagName } }) => discrError === types_1.DiscrError.Tag ? `tag "${tagName}" must be string` : `value of tag "${tagName}" must be in oneOf`,
      params: ({ params: { discrError, tag, tagName } }) => (0, codegen_1._)`{error: ${discrError}, tag: ${tagName}, tagValue: ${tag}}`
    };
    var def = {
      keyword: "discriminator",
      type: "object",
      schemaType: "object",
      error,
      code(cxt) {
        const { gen, data, schema, parentSchema, it } = cxt;
        const { oneOf } = parentSchema;
        if (!it.opts.discriminator) {
          throw new Error("discriminator: requires discriminator option");
        }
        const tagName = schema.propertyName;
        if (typeof tagName != "string")
          throw new Error("discriminator: requires propertyName");
        if (schema.mapping)
          throw new Error("discriminator: mapping is not supported");
        if (!oneOf)
          throw new Error("discriminator: requires oneOf keyword");
        const valid = gen.let("valid", false);
        const tag = gen.const("tag", (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(tagName)}`);
        gen.if((0, codegen_1._)`typeof ${tag} == "string"`, () => validateMapping(), () => cxt.error(false, { discrError: types_1.DiscrError.Tag, tag, tagName }));
        cxt.ok(valid);
        function validateMapping() {
          const mapping = getMapping();
          gen.if(false);
          for (const tagValue in mapping) {
            gen.elseIf((0, codegen_1._)`${tag} === ${tagValue}`);
            gen.assign(valid, applyTagSchema(mapping[tagValue]));
          }
          gen.else();
          cxt.error(false, { discrError: types_1.DiscrError.Mapping, tag, tagName });
          gen.endIf();
        }
        function applyTagSchema(schemaProp) {
          const _valid = gen.name("valid");
          const schCxt = cxt.subschema({ keyword: "oneOf", schemaProp }, _valid);
          cxt.mergeEvaluated(schCxt, codegen_1.Name);
          return _valid;
        }
        function getMapping() {
          var _a;
          const oneOfMapping = {};
          const topRequired = hasRequired(parentSchema);
          let tagRequired = true;
          for (let i = 0; i < oneOf.length; i++) {
            let sch = oneOf[i];
            if ((sch === null || sch === void 0 ? void 0 : sch.$ref) && !(0, util_1.schemaHasRulesButRef)(sch, it.self.RULES)) {
              const ref = sch.$ref;
              sch = compile_1.resolveRef.call(it.self, it.schemaEnv.root, it.baseId, ref);
              if (sch instanceof compile_1.SchemaEnv)
                sch = sch.schema;
              if (sch === void 0)
                throw new ref_error_1.default(it.opts.uriResolver, it.baseId, ref);
            }
            const propSch = (_a = sch === null || sch === void 0 ? void 0 : sch.properties) === null || _a === void 0 ? void 0 : _a[tagName];
            if (typeof propSch != "object") {
              throw new Error(`discriminator: oneOf subschemas (or referenced schemas) must have "properties/${tagName}"`);
            }
            tagRequired = tagRequired && (topRequired || hasRequired(sch));
            addMappings(propSch, i);
          }
          if (!tagRequired)
            throw new Error(`discriminator: "${tagName}" must be required`);
          return oneOfMapping;
          function hasRequired({ required: required2 }) {
            return Array.isArray(required2) && required2.includes(tagName);
          }
          function addMappings(sch, i) {
            if (sch.const) {
              addMapping(sch.const, i);
            } else if (sch.enum) {
              for (const tagValue of sch.enum) {
                addMapping(tagValue, i);
              }
            } else {
              throw new Error(`discriminator: "properties/${tagName}" must have "const" or "enum"`);
            }
          }
          function addMapping(tagValue, i) {
            if (typeof tagValue != "string" || tagValue in oneOfMapping) {
              throw new Error(`discriminator: "${tagName}" values must be unique strings`);
            }
            oneOfMapping[tagValue] = i;
          }
        }
      }
    };
    exports.default = def;
  }
});

// node_modules/ajv/dist/refs/json-schema-draft-07.json
var require_json_schema_draft_07 = __commonJS({
  "node_modules/ajv/dist/refs/json-schema-draft-07.json"(exports, module) {
    module.exports = {
      $schema: "http://json-schema.org/draft-07/schema#",
      $id: "http://json-schema.org/draft-07/schema#",
      title: "Core schema meta-schema",
      definitions: {
        schemaArray: {
          type: "array",
          minItems: 1,
          items: { $ref: "#" }
        },
        nonNegativeInteger: {
          type: "integer",
          minimum: 0
        },
        nonNegativeIntegerDefault0: {
          allOf: [{ $ref: "#/definitions/nonNegativeInteger" }, { default: 0 }]
        },
        simpleTypes: {
          enum: ["array", "boolean", "integer", "null", "number", "object", "string"]
        },
        stringArray: {
          type: "array",
          items: { type: "string" },
          uniqueItems: true,
          default: []
        }
      },
      type: ["object", "boolean"],
      properties: {
        $id: {
          type: "string",
          format: "uri-reference"
        },
        $schema: {
          type: "string",
          format: "uri"
        },
        $ref: {
          type: "string",
          format: "uri-reference"
        },
        $comment: {
          type: "string"
        },
        title: {
          type: "string"
        },
        description: {
          type: "string"
        },
        default: true,
        readOnly: {
          type: "boolean",
          default: false
        },
        examples: {
          type: "array",
          items: true
        },
        multipleOf: {
          type: "number",
          exclusiveMinimum: 0
        },
        maximum: {
          type: "number"
        },
        exclusiveMaximum: {
          type: "number"
        },
        minimum: {
          type: "number"
        },
        exclusiveMinimum: {
          type: "number"
        },
        maxLength: { $ref: "#/definitions/nonNegativeInteger" },
        minLength: { $ref: "#/definitions/nonNegativeIntegerDefault0" },
        pattern: {
          type: "string",
          format: "regex"
        },
        additionalItems: { $ref: "#" },
        items: {
          anyOf: [{ $ref: "#" }, { $ref: "#/definitions/schemaArray" }],
          default: true
        },
        maxItems: { $ref: "#/definitions/nonNegativeInteger" },
        minItems: { $ref: "#/definitions/nonNegativeIntegerDefault0" },
        uniqueItems: {
          type: "boolean",
          default: false
        },
        contains: { $ref: "#" },
        maxProperties: { $ref: "#/definitions/nonNegativeInteger" },
        minProperties: { $ref: "#/definitions/nonNegativeIntegerDefault0" },
        required: { $ref: "#/definitions/stringArray" },
        additionalProperties: { $ref: "#" },
        definitions: {
          type: "object",
          additionalProperties: { $ref: "#" },
          default: {}
        },
        properties: {
          type: "object",
          additionalProperties: { $ref: "#" },
          default: {}
        },
        patternProperties: {
          type: "object",
          additionalProperties: { $ref: "#" },
          propertyNames: { format: "regex" },
          default: {}
        },
        dependencies: {
          type: "object",
          additionalProperties: {
            anyOf: [{ $ref: "#" }, { $ref: "#/definitions/stringArray" }]
          }
        },
        propertyNames: { $ref: "#" },
        const: true,
        enum: {
          type: "array",
          items: true,
          minItems: 1,
          uniqueItems: true
        },
        type: {
          anyOf: [
            { $ref: "#/definitions/simpleTypes" },
            {
              type: "array",
              items: { $ref: "#/definitions/simpleTypes" },
              minItems: 1,
              uniqueItems: true
            }
          ]
        },
        format: { type: "string" },
        contentMediaType: { type: "string" },
        contentEncoding: { type: "string" },
        if: { $ref: "#" },
        then: { $ref: "#" },
        else: { $ref: "#" },
        allOf: { $ref: "#/definitions/schemaArray" },
        anyOf: { $ref: "#/definitions/schemaArray" },
        oneOf: { $ref: "#/definitions/schemaArray" },
        not: { $ref: "#" }
      },
      default: true
    };
  }
});

// node_modules/ajv/dist/ajv.js
var require_ajv = __commonJS({
  "node_modules/ajv/dist/ajv.js"(exports, module) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.MissingRefError = exports.ValidationError = exports.CodeGen = exports.Name = exports.nil = exports.stringify = exports.str = exports._ = exports.KeywordCxt = exports.Ajv = void 0;
    var core_1 = require_core();
    var draft7_1 = require_draft7();
    var discriminator_1 = require_discriminator();
    var draft7MetaSchema = require_json_schema_draft_07();
    var META_SUPPORT_DATA = ["/properties"];
    var META_SCHEMA_ID = "http://json-schema.org/draft-07/schema";
    var Ajv2 = class extends core_1.default {
      _addVocabularies() {
        super._addVocabularies();
        draft7_1.default.forEach((v) => this.addVocabulary(v));
        if (this.opts.discriminator)
          this.addKeyword(discriminator_1.default);
      }
      _addDefaultMetaSchema() {
        super._addDefaultMetaSchema();
        if (!this.opts.meta)
          return;
        const metaSchema = this.opts.$data ? this.$dataMetaSchema(draft7MetaSchema, META_SUPPORT_DATA) : draft7MetaSchema;
        this.addMetaSchema(metaSchema, META_SCHEMA_ID, false);
        this.refs["http://json-schema.org/schema"] = META_SCHEMA_ID;
      }
      defaultMeta() {
        return this.opts.defaultMeta = super.defaultMeta() || (this.getSchema(META_SCHEMA_ID) ? META_SCHEMA_ID : void 0);
      }
    };
    exports.Ajv = Ajv2;
    module.exports = exports = Ajv2;
    module.exports.Ajv = Ajv2;
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.default = Ajv2;
    var validate_1 = require_validate();
    Object.defineProperty(exports, "KeywordCxt", { enumerable: true, get: function() {
      return validate_1.KeywordCxt;
    } });
    var codegen_1 = require_codegen();
    Object.defineProperty(exports, "_", { enumerable: true, get: function() {
      return codegen_1._;
    } });
    Object.defineProperty(exports, "str", { enumerable: true, get: function() {
      return codegen_1.str;
    } });
    Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
      return codegen_1.stringify;
    } });
    Object.defineProperty(exports, "nil", { enumerable: true, get: function() {
      return codegen_1.nil;
    } });
    Object.defineProperty(exports, "Name", { enumerable: true, get: function() {
      return codegen_1.Name;
    } });
    Object.defineProperty(exports, "CodeGen", { enumerable: true, get: function() {
      return codegen_1.CodeGen;
    } });
    var validation_error_1 = require_validation_error();
    Object.defineProperty(exports, "ValidationError", { enumerable: true, get: function() {
      return validation_error_1.default;
    } });
    var ref_error_1 = require_ref_error();
    Object.defineProperty(exports, "MissingRefError", { enumerable: true, get: function() {
      return ref_error_1.default;
    } });
  }
});

// src/cli.ts
var import_yaml11 = __toESM(require_dist(), 1);
import { execFileSync as execFileSync5 } from "node:child_process";
import { existsSync as existsSync21, mkdirSync as mkdirSync16, mkdtempSync, renameSync, rmSync as rmSync7, writeFileSync as writeFileSync17, readFileSync as readFileSync23 } from "node:fs";
import { join as join24, resolve as resolve3 } from "node:path";
import { parseArgs as parseArgs11 } from "node:util";

// src/agents.ts
import { existsSync as existsSync2, readFileSync as readFileSync2, writeFileSync as writeFileSync2 } from "node:fs";
import { tmpdir } from "node:os";
import { join as join2 } from "node:path";

// src/environments.json
var environments_default = {
  "claude-code": { economico: "haiku", alias: ["haiku", "sonnet", "opus", "fable"] },
  codex: {},
  gemini: {}
};

// src/schemas/agents.json
var agents_default = {
  schema_version: 1,
  common: ["Revisi\xF3n", "Confianza", "Falt\xF3"],
  economico: ["logs-investigator", "infra-investigator"],
  agents: {
    "attack-investigator": ["Patr\xF3n", "Estado", "Ventana real", "Marcador", "Datos expuestos", "Cuentas", "Impacto en clientes", "Vulnerabilidad probable"],
    "network-investigator": ["Borde", "Lleg\xF3 al origen", "Evidencia", "Preguntas para otras fuentes", "Consultas usadas"],
    "logs-investigator": ["Muestras", "Dependencias se\xF1aladas", "Consultas"],
    "traces-investigator": ["Inicio de degradaci\xF3n", "Traza ejemplo", "Llamada saliente culpable", "Despliegues en la ventana"],
    "infra-investigator": ["Problemas abiertos", "Hallazgo de infra"],
    "code-correlator": ["Repo/versi\xF3n", "Lenguaje", "Frame clave", "Mecanismo", "Cambios recientes relevantes"],
    "solution-proposer": ["Tipo", "Mecanismo", "Mitigaci\xF3n inmediata", "Soluci\xF3n definitiva", "Riesgo", "Rollback", "Verificaci\xF3n"]
  }
};

// src/home.ts
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join, resolve } from "node:path";
var home = process.env.OPS_COPILOT_HOME ?? join(homedir(), ".ops-copilot");
var configFile = join(home, "config.json");
var UserError = class extends Error {
};
function readConfig() {
  return existsSync(configFile) ? JSON.parse(readFileSync(configFile, "utf8")) : { orgs: {} };
}
function writeConfig(config) {
  mkdirSync(home, { recursive: true });
  writeFileSync(configFile, `${JSON.stringify(config, null, 2)}
`);
}
function slug(name2, what) {
  if (!name2 || !/^[a-z0-9][a-z0-9-]*$/.test(name2)) throw new UserError(`Indica ${what} en min\xFAsculas y con guiones`);
  return name2;
}
function orgDir(name2 = readConfig().org) {
  if (!name2) throw new UserError("No hay organizaci\xF3n activa. Cr\xE9ala con /ops:org-new o \xFAnete con /ops:setup");
  const dir = readConfig().orgs[name2];
  if (!dir) throw new UserError(`No existe la organizaci\xF3n '${name2}'`);
  return dir;
}
function registerOrg(name2, dir) {
  const config = readConfig();
  if (config.orgs[name2] && config.orgs[name2] !== resolve(dir)) throw new UserError(`La organizaci\xF3n '${name2}' ya est\xE1 registrada en ${config.orgs[name2]}`);
  writeConfig({ ...config, org: name2, team: config.org === name2 ? config.team : void 0, ready: config.org === name2 ? config.ready : void 0, orgs: { ...config.orgs, [name2]: resolve(dir) } });
}
function teamNames(dir = orgDir()) {
  const teams = join(dir, "teams");
  return existsSync(teams) ? readdirSync(teams).filter((f) => f.endsWith(".yaml")).map((f) => basename(f, ".yaml")).sort() : [];
}
function teamFile(name2 = readConfig().team, dir = orgDir()) {
  if (!name2) throw new UserError("No hay equipo activo. El\xEDgelo con /ops:team o cr\xE9alo con /ops:team-new");
  if (!teamNames(dir).includes(name2)) throw new UserError(`No existe el equipo '${name2}'`);
  return join(dir, "teams", `${name2}.yaml`);
}

// src/agents.ts
var agentContracts = agents_default.agents;
var commonLabels = agents_default.common;
var economicAgents = agents_default.economico;
var environments = environments_default;
var plain = (text3) => text3.replace(/\*\*/g, "").replace(/^\s*[-#>]+\s*/, "").trim();
var unprefixed = (agent) => agent.replace(/^ops-/, "");
function readReport(text3, labels) {
  const found = {};
  let current = "";
  for (const line2 of text3.split("\n")) {
    const clean2 = plain(line2);
    const label = labels.find((l) => new RegExp(`(^|\\| )${l.replace(/[/()]/g, "\\$&")}( \\([^)]*\\))?:`).test(clean2));
    if (label) {
      current = label;
      found[label] = clean2.slice(clean2.indexOf(":", clean2.indexOf(label)) + 1).trim();
    } else if (current && clean2 && !clean2.startsWith("```")) found[current] = `${found[current]} ${clean2}`.trim();
  }
  return found;
}
function checkReport(agent, text3) {
  const own = agentContracts[unprefixed(agent)];
  if (!own) throw new UserError(`No hay un contrato para '${agent}'. Agentes: ${Object.keys(agentContracts).join(", ")}`);
  const labels = [...own, ...commonLabels];
  const report = readReport(text3, labels);
  const errors = labels.filter((l) => !report[l]).map((l) => `Falta la l\xEDnea "${l}: ..."`);
  const { Revisi\u00F3n: reviewed2, Confianza: confidence, Falt\u00F3: missing } = report;
  if (reviewed2 && !/^(completa|parcial|no disponible)/i.test(reviewed2)) errors.push("Revisi\xF3n: usa completa, parcial o no disponible");
  if (confidence && !/^(alta|media|baja)/i.test(confidence)) errors.push("Confianza: usa alta, media o baja");
  if (/^(media|baja)[.\s]*$/i.test(confidence ?? "")) errors.push("Confianza: si no es alta, agrega el motivo despu\xE9s de un guion");
  if (/^(parcial|no disponible)/i.test(reviewed2 ?? "") && /^nada\b/i.test(missing ?? "")) errors.push("Falt\xF3: la revisi\xF3n no fue completa, di qu\xE9 falt\xF3 y por qu\xE9");
  return errors;
}
function agentHook(event) {
  const agent = unprefixed(event.agent_type?.split(":").at(-1) ?? "");
  const handed = event.tool_input?.message;
  const text3 = handed ?? event.last_assistant_message ?? "";
  if (!agentContracts[agent] || !event.agent_id || !text3) return "";
  const transcript = event.agent_transcript_path;
  if (!handed && transcript && existsSync2(transcript) && readFileSync2(transcript, "utf8").includes('"SubagentHandback"')) return "";
  const retried = join2(tmpdir(), `ops-agente-${event.agent_id.replace(/\W/g, "")}`);
  const errors = checkReport(agent, text3);
  if (!errors.length || existsSync2(retried)) return "";
  writeFileSync2(retried, "", { mode: 384 });
  const reason = `Tu respuesta no cumple el formato. Entr\xE9gala completa otra vez, sin repetir consultas:
${errors.map((e) => `- ${e}`).join("\n")}`;
  return JSON.stringify(handed ? { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason } } : { decision: "block", reason });
}

// src/cases.ts
var import_yaml3 = __toESM(require_dist(), 1);
import { copyFileSync, cpSync, existsSync as existsSync13, mkdirSync as mkdirSync9, readdirSync as readdirSync11, readFileSync as readFileSync14, writeFileSync as writeFileSync9 } from "node:fs";
import { userInfo } from "node:os";
import { extname, join as join16 } from "node:path";
import { parseArgs as parseArgs2 } from "node:util";

// src/ask.ts
import { mkdirSync as mkdirSync8, writeFileSync as writeFileSync7 } from "node:fs";
import { join as join14 } from "node:path";
import { parseArgs } from "node:util";

// src/manifest.ts
var import_yaml = __toESM(require_dist(), 1);
import { readFileSync as readFileSync3 } from "node:fs";
import { join as join3 } from "node:path";
var investigationLimit = 600;
function prune(value) {
  if (Array.isArray(value)) {
    const items = value.map(prune).filter((v) => v !== void 0);
    return items.length ? items : void 0;
  }
  if (value && typeof value === "object") {
    const entries2 = Object.entries(value).map(([k, v]) => [k, prune(v)]).filter(([, v]) => v !== void 0);
    return entries2.length ? Object.fromEntries(entries2) : void 0;
  }
  return value === null || value === "" ? void 0 : value;
}
function load(file3) {
  try {
    return prune((0, import_yaml.parse)(readFileSync3(file3, "utf8"))) ?? {};
  } catch (error) {
    throw new UserError(`No se pudo leer ${file3}: ${error.message}`);
  }
}
var loadOrg = (dir = orgDir()) => load(join3(dir, "org.yaml"));
var loadTeam = (name2, dir = orgDir()) => load(teamFile(name2, dir));
function resolveService(service2, team2, org2) {
  const pattern = org2.modules.telemetry?.config.service_pattern;
  return {
    ...service2,
    stack: service2.stack ?? team2.default_stack ?? org2.default_stack,
    repo: service2.repo ?? service2.name,
    code_project: service2.code_project ?? team2.code_project,
    workload: service2.workload ?? `${service2.name}${org2.naming?.workload_suffix ?? ""}`,
    telemetry_service: service2.telemetry_service ?? pattern?.replace("{service}", service2.name)
  };
}
function target(name2, team2, org2) {
  const suffix = org2.naming?.workload_suffix ?? "";
  const plain2 = suffix && name2.endsWith(suffix) ? name2.slice(0, -suffix.length) : name2;
  const own = team2.services.find((s) => s.name === plain2 || s.workload === name2);
  const service2 = resolveService(own ?? { name: plain2 }, team2, org2);
  const { workload, telemetry_service } = service2;
  return { ...service2, workloads: own ? [workload] : [.../* @__PURE__ */ new Set([name2, workload])], targets: own ? [telemetry_service ?? workload] : [.../* @__PURE__ */ new Set([name2, telemetry_service ?? workload])] };
}
var plainModel = (model) => model.toLowerCase().replace(/\[.*\]$/, "").replace(/-\d{8}$/, "");
function blockedModel(model, org2, team2) {
  const allowed = team2?.data_policy?.allowed_models ?? org2.data_policy?.allowed_models;
  if (!allowed || !model || allowed.some((a) => plainModel(a) === plainModel(model))) return "";
  return `La organizaci\xF3n no permite enviar datos de producci\xF3n a '${model}'. Permitidos: ${allowed.join(", ")}. Pide a la persona que cambie de modelo`;
}
function context(org2, team2, flowName) {
  const { services, flows, external_deps, known_issues, budgets, data_policy, ...rest } = team2;
  const flow = flowName ? flows[flowName] : void 0;
  if (flowName && !flow) throw new UserError(`No existe el flujo '${flowName}'. Flujos: ${Object.keys(flows).join(", ")}`);
  const used = flow && /* @__PURE__ */ new Set([...flow.hops, ...flow.side_deps ?? []]);
  return prune({
    organization: {
      ...org2,
      budgets: { ...org2.budgets, ...budgets },
      data_policy: {
        allowed_models: data_policy?.allowed_models ?? org2.data_policy?.allowed_models,
        mask: [.../* @__PURE__ */ new Set([...org2.data_policy?.mask ?? [], ...data_policy?.mask ?? []])]
      }
    },
    team: rest,
    flows: flow ? { [flowName]: flow } : Object.fromEntries(Object.entries(flows).map(([name2, f]) => [name2, f.description])),
    services: services.filter((s) => !used || used.has(s.name)).map((s) => flow ? resolveService(s, team2, org2) : { name: s.name, layer: s.layer }),
    external_deps: Object.fromEntries(Object.entries(external_deps ?? {}).filter(([name2]) => !used || used.has(name2))),
    known_issues: known_issues?.filter((k) => !flow || !k.flows || k.flows.includes(flowName))
  });
}

// src/mask.ts
import { createHash } from "node:crypto";
var tail = (digits) => `***${digits.replace(/\D/g, "").slice(-2)}`;
var secrets = [
  [/\bcf[a-z]{1,3}_[\w-]{20,}/g, "[token]"],
  [/eyJ[\w-]+\.[\w-]+(\.[\w-]*)?/g, "[token]"],
  [/\b(bearer|basic)\s+[\w.+/=-]{8,}/gi, "$1 [token]"],
  [/((?:password|passwd|secret|token|api[-_]?key|contraseña|clave)["']?\s*[:=]\s*["']?)(?!\$\{|\[token\])[^\s"',;&}()]{4,}(?![\w.]*\()/gi, "$1[oculto]"]
];
var personal = [
  [/((?:\botp|\bpin|c[oó]digo de verificaci[oó]n)\D{0,12}?)\d{4,8}\b/gi, "$1[otp]"],
  [/[\w.+-]+(@|%40)([\w-]+\.[\w.-]+)/g, "***$1$2"],
  [/(?<![\w.])\d{4}[ -]\d{4}[ -]\d{4}[ -]\d{4}(?!\w)/g, tail],
  [/\+\d{1,3}[ -]?\d{3}[ -]?\d{3}[ -]?\d{3,4}(?!\w)/g, tail],
  [/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|(?<!\w)\d{7,}(?!\w)/gi, (match) => match.includes("-") ? match : tail(match)],
  [/(?<![\w/.])(?!10\.|127\.|169\.254\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)(\d{1,3}\.\d{1,3}\.\d{1,3})\.\d{1,3}(?![\w.])/g, "$1.x"]
];
var apply = (rules2, text3) => rules2.reduce((out, [pattern, by]) => out.replace(pattern, by), text3);
var maskSecrets = (text3) => apply(secrets, text3);
var mask = (text3) => apply(personal, maskSecrets(text3));
function deep(value) {
  if (typeof value === "string") return mask(value);
  if (Array.isArray(value)) return value.map(deep);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, deep(v)]));
  return value;
}
function maskRows(rows, columns2) {
  return rows.map((row) => Object.fromEntries(Object.entries(row).map(([name2, value]) => [name2, columns2?.[name2] === "person" ? value && createHash("sha256").update(String(value)).digest("hex").slice(0, 12) : columns2 && columns2[name2] !== "text" ? value : deep(value)])));
}

// src/modules.ts
import { join as join12 } from "node:path";

// src/code/azure-devops.ts
import { execFile } from "node:child_process";
import { promisify } from "node:util";
var api = "api-version=7.1";
var resource = "499b84ac-1321-427f-aa17-267ca6975798";
var azureDevopsAccess = {
  tools: [{ command: "az", brew: "azure-cli", windows: ["winget", "install", "--exact", "--id", "Microsoft.AzureCLI", "--accept-source-agreements", "--accept-package-agreements", "--disable-interactivity"], url: "https://learn.microsoft.com/cli/azure/install-azure-cli" }],
  ready: ({ tenant }) => ["az", "account", "get-access-token", "--resource", resource, "--tenant", tenant, "--query", "expiresOn", "-o", "tsv"],
  login: ({ tenant }) => ["az", "login", "--tenant", tenant, "--allow-no-subscriptions"]
};
function azureDevops(config, exec = promisify(execFile)) {
  let token;
  async function login2() {
    try {
      const { stdout } = await exec("az", ["account", "get-access-token", "--resource", resource, "--tenant", config.tenant, "--query", "accessToken", "-o", "tsv"], { shell: process.platform === "win32" });
      return stdout.trim();
    } catch {
      throw new UserError("No hay sesi\xF3n en el repositorio de c\xF3digo. Ejecuta /ops:setup");
    }
  }
  async function call(url, body2) {
    const response = await fetch(url, {
      method: body2 ? "POST" : "GET",
      headers: { authorization: `Bearer ${await (token ??= login2())}`, accept: "application/json", "content-type": "application/json" },
      body: body2 ? JSON.stringify(body2) : void 0,
      signal: AbortSignal.timeout(3e4)
    });
    if (response.ok && response.headers.get("content-type")?.includes("json")) return response.json();
    throw new UserError(`El repositorio de c\xF3digo respondi\xF3 ${response.status}: ${response.status === 404 ? "no existe" : "sin acceso o con error"}`);
  }
  const root5 = (project) => `https://dev.azure.com/${config.organization}/${encodeURIComponent(project)}/_apis`;
  const git2 = (project, repo) => `${root5(project)}/git/repositories/${encodeURIComponent(repo)}`;
  const at3 = (commit) => commit ? `&versionDescriptor.versionType=commit&versionDescriptor.version=${encodeURIComponent(commit)}` : "";
  const buildId = (image) => {
    const id = new RegExp(config.build_id_pattern ?? "^(\\d+)$").exec(image)?.[1];
    if (!id) throw new UserError(`No se puede deducir el build de '${image}'. Revisa modules.code.config.build_id_pattern`);
    return id;
  };
  return {
    repos: async (project) => (await call(`${root5(project)}/git/repositories?${api}`)).value.map((r) => r.name),
    async version(project, image) {
      const build = await call(`${root5(project)}/build/builds/${buildId(image)}?${api}`);
      return { build: String(build.id), commit: build.sourceVersion, branch: build.sourceBranch, finished: build.finishTime };
    },
    files: async (project, repo, commit) => (await call(`${git2(project, repo)}/items?recursionLevel=full&${api}${at3(commit)}`)).value.filter((f) => !f.isFolder).map((f) => f.path.slice(1)),
    read: async (project, repo, path, commit) => (await call(`${git2(project, repo)}/items?path=${encodeURIComponent(`/${path}`)}&includeContent=true&${api}${at3(commit)}`)).content,
    async search(project, repo, text3) {
      const { results } = await call(`https://almsearch.dev.azure.com/${config.organization}/${encodeURIComponent(project)}/_apis/search/codesearchresults?${api}`, {
        searchText: text3,
        $top: 25,
        $skip: 0,
        filters: { Project: [project], ...repo && { Repository: [repo] } }
      });
      return results.map((r) => ({ repo: r.repository.name, path: r.path.slice(1) }));
    },
    async commits(project, repo, { from, to }) {
      const { value } = await call(`${git2(project, repo)}/commits?searchCriteria.fromDate=${from}&searchCriteria.toDate=${to}&searchCriteria.$top=30&${api}`);
      return value.map((c) => ({ commit: c.commitId, author: c.author.name, date: c.author.date, message: c.comment }));
    },
    async changes(project, build) {
      const { value } = await call(`${root5(project)}/build/builds/${buildId(build)}/changes?${api}`);
      return value.map((c) => ({ commit: c.id, author: c.author?.displayName, date: c.timestamp, message: c.message }));
    }
  };
}

// src/language/generic.ts
var formats = [
  { pattern: /File "([^"]+)", line (\d+), in (\S+)/g, path: 1, line: 2, symbol: 3 },
  { pattern: /\bat (?:(?:async )?([^\s(]+) \()?((?:file:\/\/)?[^\s():]+\.\w+):(\d+):\d+\)?/g, path: 2, line: 3, symbol: 1 },
  { pattern: /\bat (\S+)\(.*?\) in (.+?):line (\d+)/g, path: 2, line: 3, symbol: 1 },
  { pattern: /(?:^|\s)([\w./-]+\.(?:go|rs|rb|php))[:(](\d+)/g, path: 1, line: 2, symbol: 1 }
];
var foreign = /node_modules|site-packages|dist-packages|node:|\/usr\/|\/go\/pkg\//;
var generic = {
  name: "generico",
  confidence: "baja",
  frames: (text3) => formats.flatMap(({ pattern, path, line: line2, symbol }) => [...text3.matchAll(pattern)].map((m) => ({ symbol: m[symbol] ?? m[path], path: m[path].replace(/^file:\/\//, "").replace(/^\/(app|usr\/src\/app|src|workspace)\//, ""), line: Number(m[line2]) }))).filter((f) => !foreign.test(f.path)).slice(0, 8),
  config: /^(?!.*(test|node_modules)).*(config|settings|application|appsettings)[^/]*\.(ya?ml|json|toml|properties|ini|py|ts|js)$/i,
  injection: { "errores de sintaxis SQL": "inyecci\xF3n SQL", "errores al leer XML": "XXE", "errores de plantilla": "inyecci\xF3n de plantillas", "errores de deserializaci\xF3n": "deserializaci\xF3n insegura" },
  failures: [
    { type: "m\xE1quina virtual", pattern: /out of memory|heap limit|MemoryError|stack overflow|maximum call stack|RecursionError/i, discard_if: "es un solo pod o un solo request muy grande" },
    { type: "red", pattern: /ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ECONNRESET|no such host|connection refused|connection reset|no route to host|name resolution/i, discard_if: "un solo destino falla: es ese destino, no la red" },
    { type: "configuraci\xF3n o credenciales", pattern: /access denied|authentication failed|certificate|permission denied|missing (?:env|config)/i, discard_if: "ya ocurr\xEDa antes de la ventana" },
    { type: "c\xF3digo", pattern: /TypeError|ReferenceError|KeyError|AttributeError|IndexError|nil pointer|NullReference|panic:/, discard_if: "el error nace de una respuesta vac\xEDa o rara de otro servicio que ya fallaba" }
  ]
};

// src/language/java-spring.ts
var foreign2 = /^(java|javax|jakarta|jdk|sun|com\.sun|kotlin|org\.springframework|org\.apache|org\.hibernate|org\.aspectj|org\.eclipse|io\.undertow|ch\.qos|com\.fasterxml|com\.zaxxer|com\.mysql|org\.postgresql|io\.netty|io\.lettuce|io\.micrometer|io\.opentelemetry|reactor|feign|redis\.clients|net\.bytebuddy)\./;
var javaSpring = {
  name: "java-spring",
  confidence: "alta",
  frames(text3) {
    const calls2 = [...text3.matchAll(/\bat (?:[\w.$@-]+\/{1,2})*([\w.$]+)\.([\w$<>]+)\((\w+\.(?:java|kt)):(\d+)\)/g)].filter(([, type]) => !foreign2.test(type)).map(([, type, method, file3, line2]) => ({ symbol: `${type}.${method}`, path: [...type.split(".").slice(0, -1), file3].join("/"), line: Number(line2) }));
    if (calls2.length) return calls2.slice(0, 8);
    return [...text3.matchAll(/\[((?:[a-z]\w*\.)+)([A-Z]\w+):(\d+)\]/g)].filter(([, pkg]) => !/^(o\.s|o\.a|o\.h|org\.springframework|org\.apache)\./.test(pkg)).map(([, pkg, type, line2]) => ({ symbol: pkg + type, path: `${type}.java`, line: Number(line2) }));
  },
  config: /src\/main\/resources\/(application|bootstrap)(-(prod|production))?\.(properties|ya?ml)$/,
  injection: {
    "SQLSyntaxErrorException, BadSqlGrammarException": "inyecci\xF3n SQL",
    "SpelEvaluationException, TemplateProcessingException": "inyecci\xF3n de plantillas o expresiones",
    "SAXParseException": "XXE",
    "InvalidClassException, ClassNotFoundException con clases ajenas": "deserializaci\xF3n insegura",
    "SignatureException, MalformedJwtException": "JWT manipulado"
  },
  failures: [
    { type: "m\xE1quina virtual", pattern: /OutOfMemoryError|StackOverflowError|GC overhead|unable to create (?:new )?native thread/, discard_if: "es un solo pod o un solo request muy grande" },
    { type: "red", pattern: /UnknownHostException|NoRouteToHostException|ConnectException|Connection refused|Connection reset|SocketException/, discard_if: "un solo destino falla: es ese destino, no la red" },
    { type: "configuraci\xF3n o credenciales", pattern: /SSLHandshakeException|CertificateException|Access denied for user|BeanCreationException|Could not resolve placeholder/, discard_if: "ya ocurr\xEDa antes de la ventana" },
    { type: "base de datos", pattern: /Deadlock found|Lock wait timeout|Too many connections|Communications link failure|Data truncation/, discard_if: "la consulta que falla no est\xE1 en el flujo afectado" },
    { type: "c\xF3digo", pattern: /NullPointerException|IndexOutOfBounds|ClassCastException|NumberFormatException|IllegalStateException|ConcurrentModification|LazyInitializationException|MismatchedInputException/, discard_if: "el error nace de una respuesta vac\xEDa o rara de otro servicio que ya fallaba" }
  ]
};

// src/telemetry/cache.ts
import { createHash as createHash2 } from "node:crypto";
import { existsSync as existsSync3, mkdirSync as mkdirSync2, readdirSync as readdirSync2, readFileSync as readFileSync4, rmSync, statSync, writeFileSync as writeFileSync3 } from "node:fs";
import { join as join4 } from "node:path";

// src/telemetry/port.ts
var statuses = { total: "number", base: "number", ok: "number", s4xx: "number", s5xx: "number", ips: "number" };
var define = (operations2) => operations2;
var operations = define({
  endpoints: { about: "Todos los endpoints que reciben clientes, frente a la l\xEDnea base. La usa triage.", compares: true, columns: { service: "exact", endpoint: "text", samples: "number", ...statuses, agents: "number" } },
  dependencies: { about: "Llamadas y latencia de cada dependencia compartida, por servicio, sin contar la espera de una conexi\xF3n libre. La usa triage.", accepts: ["services"], compares: true, columns: { kind: "exact", instance: "exact", service: "exact", samples: "number", total: "number", base: "number", ms: "number", base_ms: "number" } },
  volume: { about: "Requests exactos de un endpoint por c\xF3digo de respuesta.", needs: ["endpoint"], free: true, columns: { service: "exact", endpoint: "exact", status: "exact", total: "number" } },
  "flow-services": { about: "Servicios que participan en las trazas que entran por un servicio. Usa 15 minutos: escanea mucho.", needs: ["services"], columns: { service: "exact", traces: "number", failed: "number" } },
  health: { about: "Requests, fallidos y p95 por servicio.", needs: ["services"], columns: { service: "exact", total: "number", failed: "number", p95_ms: "number" } },
  timeline: { about: "Requests, fallidos y p95 en el tiempo. Por minuto si la ventana es de 30 minutos o menos.", needs: ["services"], accepts: ["client"], columns: { time: "time", service: "exact", total: "number", failed: "number", p95_ms: "number" } },
  "failed-endpoints": { about: "Endpoints con requests fallidos y su c\xF3digo.", needs: ["services"], columns: { service: "exact", endpoint: "text", status: "exact", total: "number" } },
  exceptions: { about: "Excepciones en las trazas fallidas.", needs: ["services"], columns: { service: "exact", type: "exact", message: "text", total: "number" } },
  "error-signatures": { about: "Errores de los logs agrupados por firma, frente a la l\xEDnea base.", needs: ["services"], compares: true, columns: { service: "exact", logger: "exact", signature: "text", total: "number", base: "number", state: "exact", first: "time", last: "time" } },
  "log-samples": { about: "Hasta 3 l\xEDneas de log que contienen un texto, con su traza y su stacktrace.", needs: ["services", "text"], columns: { time: "time", service: "exact", trace: "exact", content: "text" } },
  "log-matches": { about: "Cuenta las l\xEDneas de log que cumplen un filtro propio de la telemetr\xEDa. Sirve para probar una firma. El filtro va en la misma forma que error_filter del contexto.", needs: ["services", "filter"], columns: { service: "exact", total: "number", first: "time", last: "time" } },
  affected: { about: "Personas con el error que contiene --text (varios textos separados con ||): cu\xE1ntas se recuperaron, volvieron o no. --success es el texto del log que prueba que el flujo termin\xF3 bien. Usa una ventana que llegue hasta la recuperaci\xF3n, y suma los servicios donde s\xED aparece la persona. Con --out <carpeta nueva> guarda un CSV por estado, con la lista completa.", needs: ["services", "text"], accepts: ["success"], columns: { person: "person", total: "number", first: "time", last: "time", later: "time", done: "time" } },
  trace: { about: "Una traza completa, en orden.", needs: ["trace"], columns: { time: "time", service: "exact", span: "text", endpoint: "text", status: "exact", failed: "exact", ms: "number" } },
  events: { about: "Alertas de la plataforma sobre los servicios: recursos, reinicios, disponibilidad, errores y lentitud.", needs: ["services"], columns: { service: "exact", type: "exact", name: "text", status: "exact", total: "number", first: "time" } },
  problems: { about: "Problemas abiertos ahora en toda la plataforma.", current: true, columns: { id: "exact", name: "text", first: "time" } },
  traffic: { about: "Tr\xE1fico de todo el ambiente por minuto y datos de red recibidos. Muestra cortes generales y rebotes.", free: true, columns: { time: "time", total: "number", received_mb: "number" } },
  outbound: { about: "Llamadas HTTP salientes por destino, con p95 y fallos frente a la l\xEDnea base. Delata a un proveedor externo o servicio lento.", needs: ["services"], compares: true, columns: { service: "exact", destination: "exact", total: "number", base: "number", failed: "number", base_failed: "number", p95_ms: "number", base_p95_ms: "number" } },
  "outbound-timeline": { about: "Llamadas HTTP salientes a un destino (--text), en el tiempo: cu\xE1ndo se puso lento y si subi\xF3 el volumen.", needs: ["services", "text"], columns: { time: "time", total: "number", failed: "number", p50_ms: "number", p95_ms: "number" } },
  "pool-wait": { about: "Espera por una conexi\xF3n libre a la base de datos. Es un s\xEDntoma: algo retiene las conexiones.", needs: ["services"], compares: true, columns: { service: "exact", instance: "exact", total: "number", base: "number", ms: "number", base_ms: "number" } },
  queues: { about: "Mensajes por cola y sentido, con tiempo y fallos frente a la l\xEDnea base.", needs: ["services"], compares: true, columns: { service: "exact", system: "exact", queue: "exact", role: "exact", total: "number", base: "number", failed: "number", ms: "number", base_ms: "number" } },
  runtime: { about: "M\xE1quina virtual del lenguaje: memoria usada frente a su m\xE1ximo, % del tiempo en pausa por limpieza de memoria e hilos.", needs: ["services"], compares: true, free: true, columns: { service: "exact", heap_pct: "number", pause_pct: "number", base_pause_pct: "number", threads: "number", base_threads: "number" } },
  network: { about: "Red de cada servicio: % de paquetes reenviados, conexiones cortadas o vencidas y tiempo de ida y vuelta.", needs: ["services"], compares: true, free: true, columns: { service: "exact", resent_pct: "number", base_resent_pct: "number", resets: "number", timeouts: "number", round_trip_ms: "number", base_round_trip_ms: "number" } },
  nodes: { about: "Nodos del cluster con problemas de memoria, disco, procesos, red o disponibilidad.", free: true, columns: { node: "exact", condition: "exact", first: "time" } },
  resources: { about: "Memoria y CPU m\xE1ximas frente al l\xEDmite, desde cu\xE1ndo la CPU pasa del 85 %, CPU frenada, muertes por memoria y reinicios.", needs: ["services"], free: true, columns: { service: "exact", memory_pct: "number", cpu_millicores: "number", cpu_pct: "number", throttled_pct: "number", oom_kills: "number", restarts: "number", saturated_since: "time" } },
  pods: { about: "Estado actual de cada instancia y por qu\xE9 termin\xF3 la anterior.", needs: ["services"], free: true, current: true, columns: { service: "exact", pod: "exact", phase: "exact", restarts: "number", last_exit: "exact", started: "time" } },
  deployments: { about: "Versiones que atendieron tr\xE1fico en las 24 horas previas al final de la ventana.", needs: ["services"], columns: { service: "exact", version: "exact", first: "time", last: "time" } },
  owner: { about: "Equipo due\xF1o de cada servicio, seg\xFAn su etiqueta.", needs: ["services"], free: true, columns: { service: "exact", owner: "exact" } },
  owned: { about: "Servicios de un equipo due\xF1o. Sin --owner, lista los due\xF1os.", accepts: ["owner"], free: true, columns: { owner: "exact", service: "exact" } },
  find: { about: "Servicios cuyo nombre contiene un texto.", needs: ["text"], free: true, current: true, columns: { service: "exact" } },
  routes: { about: "Rutas an\xF3malas: suben de volumen, de 4xx o de 5xx frente a la l\xEDnea base.", needs: ["services"], compares: true, columns: { service: "exact", method: "exact", route: "text", samples: "number", ...statuses, base4xx: "number", base5xx: "number" } },
  clients: { about: "Clientes nuevos: User-Agents casi ausentes en la l\xEDnea base. \xDAsala en servicios de entrada.", needs: ["services"], compares: true, columns: { client: "exact", samples: "number", ...statuses, routes: "number", route: "text" } },
  probing: { about: "Sondeo, bypass por ruta, payloads y esc\xE1neres en todos los servicios. Usa tramos de 1 hora: escanea mucho.", accepts: ["services"], columns: { service: "exact", kind: "exact", status: "exact", samples: "number", total: "number", routes: "number", ips: "number", client: "exact", examples: "text" } },
  "ip-concentration": { about: "Reparto de los requests de una ruta entre IPs.", needs: ["services", "route"], columns: { service: "exact", ips: "number", total: "number", p50: "number", max: "number" } },
  "legit-impact": { about: "Tr\xE1fico de un cliente sospechoso frente al resto, en el tiempo.", needs: ["services", "client"], columns: { time: "time", suspect: "number", suspect_ok: "number", rest: "number", rest_5xx: "number", rest_p95_ms: "number" } },
  trail: { about: "Todo lo que toc\xF3 un cliente, en cualquier servicio.", needs: ["client"], columns: { service: "exact", method: "exact", route: "text", total: "number", ok: "number", ips: "number", first: "time", last: "time" } },
  enumeration: { about: "Clientes que recorren muchos recursos distintos en una misma ruta.", needs: ["services"], columns: { service: "exact", route: "text", ip: "text", total: "number", resources: "number", ok: "number", s401_403: "number", s404: "number" } },
  "auth-errors": { about: "Errores de inicio de sesi\xF3n frente a la l\xEDnea base.", compares: true, columns: { type: "exact", client: "exact", reason: "text", total: "number", base: "number", ips: "number" } },
  destinations: { about: "Dominios externos a los que nadie llamaba en la l\xEDnea base.", compares: true, columns: { destination: "exact", samples: "number", total: "number", services: "number", service: "exact" } },
  images: { about: "Contenedores con im\xE1genes de registros no conocidos.", free: true, current: true, columns: { namespace: "exact", service: "exact", image: "exact", containers: "number", first: "time" } },
  "node-access": { about: "Pods con acceso al nodo, fuera de los namespaces de plataforma.", free: true, current: true, columns: { namespace: "exact", service: "exact", pods: "number", first: "time" } },
  "load-balancers": { about: "Balanceadores del cluster. internal=false es p\xFAblico.", free: true, current: true, columns: { namespace: "exact", name: "exact", internal: "exact", first: "time" } },
  "cluster-changes": { about: "Cambios de despliegue, reinicios por falla de la comprobaci\xF3n de salud o por memoria, pods que no arrancan, accesos denegados e im\xE1genes que no bajan.", accepts: ["services"], columns: { namespace: "exact", service: "exact", event: "text", total: "number", first: "time" } },
  "network-spikes": { about: "Servicios que env\xEDan m\xE1s del triple de datos que en la l\xEDnea base.", compares: true, free: true, columns: { namespace: "exact", service: "exact", sent_mb: "number", base_mb: "number" } },
  "cpu-spikes": { about: "Servicios que usan m\xE1s del triple de CPU que en la l\xEDnea base.", compares: true, free: true, columns: { namespace: "exact", service: "exact", cpu_millicores: "number", base_millicores: "number" } }
});
var acceptedCredential = "credencial de cliente aceptada, sin permiso para usarla";
function cast(rows, columns2) {
  return rows.map((row) => Object.fromEntries(Object.entries(columns2).map(([name2, kind]) => {
    const value = row[name2];
    if (value === null || value === void 0) return [name2, void 0];
    return [name2, kind === "number" ? Number(value) : Array.isArray(value) ? value.join(" ") : String(value)];
  })));
}
function segments(rows) {
  const after = (time, last) => Boolean(time) && Date.parse(String(time)) > Date.parse(String(last));
  return rows.map((r) => ({ ...r, state: !r.person ? "sin identificar" : after(r.done, r.last) ? "recuperado" : after(r.later, r.last) ? "volvi\xF3 sin ese error" : "no volvi\xF3" }));
}
function signature(text3) {
  return text3.replace(/[0-9a-f]{8}-[0-9a-f-]{27}|\b(?=[a-f]*\d)[0-9a-f]{12,}\b/gi, "#").replace(/\d+/g, "#").trim().slice(0, 120);
}
function groupSignatures(rows) {
  const groups2 = Object.values(Object.groupBy(rows, (r) => JSON.stringify([r.service, r.logger, signature(String(r.signature))])));
  return groups2.map((group) => {
    const sum3 = (key) => group.reduce((n3, r) => n3 + Number(r[key] ?? 0), 0);
    const times2 = (key) => group.map((r) => r[key]).filter((t) => t).map(String).sort();
    const [total2, base2] = [sum3("total"), sum3("base")];
    return {
      service: group[0].service,
      logger: group[0].logger,
      signature: signature(String(group[0].signature)),
      total: total2,
      base: base2,
      state: base2 === 0 ? "nueva" : total2 >= base2 * 3 ? "en alza" : "habitual",
      first: times2("first")[0],
      last: times2("last").at(-1)
    };
  }).filter((r) => r.total > 0).sort((a, b) => Number(a.state === "habitual") - Number(b.state === "habitual") || b.total - a.total).slice(0, 25);
}

// src/telemetry/cache.ts
var settled = 10 * 6e4;
var lifetime = 7 * 864e5;
function cached(inner, dir, now2 = Date.now) {
  return {
    ...inner,
    async run(operation, query) {
      const { current, columns: columns2 } = operations[operation];
      if (current || operation === "affected" || Date.parse(query.to) > now2() - settled) return inner.run(operation, query);
      const file3 = join4(dir, `${createHash2("sha256").update(JSON.stringify([operation, columns2, query])).digest("hex").slice(0, 24)}.json`);
      if (existsSync3(file3)) return { ...JSON.parse(readFileSync4(file3, "utf8")), scanned_gb: 0, cached: true };
      const result = await inner.run(operation, query);
      if (result.incomplete) return result;
      mkdirSync2(dir, { recursive: true, mode: 448 });
      for (const old of readdirSync2(dir).map((f) => join4(dir, f))) if (now2() - statSync(old).mtimeMs > lifetime) rmSync(old, { force: true });
      const safe2 = { ...result, rows: maskRows(result.rows, columns2) };
      writeFileSync3(file3, JSON.stringify(safe2), { mode: 384 });
      return safe2;
    }
  };
}

// src/telemetry/dynatrace.ts
import { execFile as execFile2 } from "node:child_process";
import { promisify as promisify2 } from "node:util";
var text = (value) => JSON.stringify(value);
var list = (values) => `array(${values.map(text).join(", ")})`;
var field = (name2) => `\`${name2.replaceAll("`", "")}\``;
var at = ({ from, to }) => `from:${text(from)}, to:${text(to)}`;
var back = (end, days) => `from:${text(new Date(Date.parse(end) - days * 864e5).toISOString())}, to:${text(end)}`;
var step = (q) => Date.parse(q.to) - Date.parse(q.from) > 18e5 ? "5m" : "1m";
var deployed = 'smartscapeNodes "*" | filter in(type, array("K8S_DEPLOYMENT", "K8S_STATEFULSET", "K8S_DAEMONSET"))';
var weigh = "| fieldsAdd n=coalesce(toLong(supportability.atm_sampling_ratio), 1)";
var weighSample = "| fieldsAdd n=10*coalesce(toLong(supportability.atm_sampling_ratio), 1)";
var sum = (condition) => `sum(if(${condition}, n, else:0))`;
var inServices = (q) => `in(k8s.workload.name, ${list(q.workloads)})`;
var both = (source2, options2, filter, q) => {
  const part = (w, v) => `fetch ${source2}, ${at(w)}${options2} | filter ${filter} | fieldsAdd v="${v}"`;
  return `${part(q, "now")}
| append [${part(q.base, "base")}]`;
};
var now = 'v=="now"';
var base = 'v=="base"';
var counts = `samples=countIf(${now}), total=${sum(now)}, base=${sum(base)}, ok=${sum(`${now} and code<300`)}, s4xx=${sum(`${now} and code>=400 and code<500`)}, s5xx=${sum(`${now} and code>=500`)}`;
var contains = (name2, values) => values.map((v) => `contains(${name2}, ${text(v)})`).join(" or ");
var anyCase = (name2, values) => values.map((v) => `contains(${name2}, ${text(v)}, caseSensitive:false)`).join(" or ");
var probes = ["/.env", "/.git", "swagger", "api-docs", "wp-admin", "xmlrpc"];
var bypasses = ["..", "%2e", "%2f"];
var payloads = ["%27", "%22", "%3c", "%24%7b", "%23%7b", "%0a", "%00", "jndi", "union%20", "select%20", "sleep(", "etc/passwd", "169.254.169.254"];
var healthPaths = ["/health", "/healthz", "/livez", "/readyz", "/live", "/ready", "/liveness", "/readiness"];
var scanners = ["sqlmap", "nuclei", "nikto", "gobuster", "ffuf", "feroxbuster", "masscan", "zgrab", "wpscan", "nmap"];
var authErrors = {
  keycloak: (q) => `${both("logs", "", `k8s.workload.name == ${text(q.security.auth_workload)} and matchesPhrase(content, "org.keycloak.events")`, q)}
| parse content, "LD \\"type=\\\\\\"\\" LD:type \\"\\\\\\"\\" LD \\"clientId=\\\\\\"\\" LD:client \\"\\\\\\"\\""
| parse content, "LD \\"error=\\\\\\"\\" LD:error \\"\\\\\\"\\""
| parse error, "LD \\"getError=\\" LD:detail \\",\\""
| parse content, "LD \\" reason=\\\\\\"\\" LD:why \\"\\\\\\"\\""
| parse content, "LD \\"ipAddress=\\\\\\"\\" LD:ip \\"\\\\\\"\\""
| fieldsAdd reason=if(why=="Client not enabled to retrieve service account", ${text(acceptedCredential)}, else:coalesce(detail, if(isNotNull(why), concat(error, ": ", substring(why, from:0, to:80))), error))
| summarize total=countIf(${now}), base=countIf(${base}), ips=countDistinct(if(${now},ip)), by:{type, client, reason}
| filter total>0
| fieldsAdd first=if(reason==${text(acceptedCredential)}, 0, else:1)
| sort first asc, total desc | limit 200`
};
function queries(config) {
  const ip = field(config.client_ip_field ?? "");
  const agent = field(config.user_agent_field ?? "");
  const roots = (q, filter) => `fetch spans, ${at(q)}
| filter request.is_root_span == true and ${filter}`;
  const byClient = (q) => `contains(${agent}, ${text(q.client)})`;
  const owners = (q) => `fetch events, ${back(q.to, 14)}
| filter event.kind == "DAVIS_EVENT"`;
  const prefix2 = config.owner_tag_prefix;
  return {
    endpoints: (q) => `${both("spans", ", samplingRatio:10", `request.is_root_span == true and isNotNull(${ip})`, q)}
| fieldsAdd ip=${ip}, ua=${agent}, code=http.response.status_code
${weighSample}
| summarize ${counts}, ips=countDistinct(if(${now},ip)), agents=countDistinct(if(${now},ua)), by:{service=k8s.workload.name, endpoint=endpoint.name}
| filter total>0 | sort total desc | limit 3000`,
    dependencies: (q) => `${both("spans", ", samplingRatio:10", `isNotNull(db.system) and isNotNull(server.address) and coalesce(db.operation.name, "") != "CONNECT"${q.workloads.length ? ` and ${inServices(q)}` : ""}`, q)}
${weighSample}
| summarize samples=countIf(${now}), total=${sum(now)}, base=${sum(base)}, ms=coalesce(avg(if(${now},toLong(duration)))/1000000.0, 0), base_ms=coalesce(avg(if(${base},toLong(duration)))/1000000.0, 0), by:{kind=db.system, instance=server.address, service=k8s.workload.name}
| filter total>0 | sort total desc | limit 3000`,
    volume: (q) => `timeseries s=sum(dt.service.request.count), ${at(q)}, by:{dt.service.name, endpoint.name, http.response.status_code}, filter:{endpoint.name == ${text(q.endpoint)}}
| fields service=dt.service.name, endpoint=endpoint.name, status=http.response.status_code, total=arraySum(s) | sort total desc`,
    "flow-services": (q) => `${roots(q, inServices(q))}
| summarize c=count(), by:{trace.id} | limit 200 | fieldsKeep trace.id
| join [fetch spans, ${at(q)} | filter request.is_root_span == true | fields trace.id, k8s.workload.name, request.is_failed], on:{trace.id}, fields:{k8s.workload.name, request.is_failed}
| summarize traces=countDistinct(trace.id), failed=countIf(request.is_failed == true), by:{service=k8s.workload.name}
| sort traces desc`,
    health: (q) => `${roots(q, inServices(q))}
${weigh}
| summarize total=sum(n), failed=${sum("request.is_failed == true")}, p95_ms=toLong(percentile(duration, 95))/1000000.0, by:{service=k8s.workload.name}
| sort failed desc`,
    timeline: (q) => `${roots(q, inServices(q))}${q.client ? ` and ${byClient(q)}` : ""}
${weigh}
| summarize total=sum(n), failed=${sum("request.is_failed == true")}, p95_ms=toLong(percentile(duration, 95))/1000000.0, by:{time=bin(start_time, ${step(q)}), service=k8s.workload.name}
| sort time asc | limit 400`,
    "failed-endpoints": (q) => `${roots(q, `request.is_failed == true and ${inServices(q)}`)}
${weigh}
| summarize total=sum(n), by:{service=k8s.workload.name, endpoint=endpoint.name, status=http.response.status_code}
| sort total desc | limit 25`,
    exceptions: (q) => `fetch spans, ${at(q)}
| filter request.is_failed == true and ${inServices(q)}
| expand span.events | filter span.events[span_event.name] == "exception"
${weigh}
| summarize total=sum(n), by:{service=k8s.workload.name, type=span.events[exception.type], message=substring(span.events[exception.message], from:0, to:160)}
| sort total desc | limit 20`,
    "error-signatures": (q) => `${both("logs", "", `${inServices(q)} and ${config.error_filter}`, q)}
| parse content, ${text(config.log_pattern ?? "DATA:msg")}
| summarize total=countIf(${now}), base=countIf(${base}), first=min(if(${now},timestamp)), last=max(if(${now},timestamp)), by:{service=k8s.workload.name, ${config.log_pattern ? "logger, " : ""}signature=substring(coalesce(msg, content), from:0, to:200)}
| sort total desc | limit 2000`,
    "log-samples": (q) => `fetch logs, ${at(q)}
| filter ${inServices(q)} and matchesPhrase(content, ${text(q.text)})
| fields time=timestamp, service=k8s.workload.name, trace=trace_id, content | limit 3`,
    "log-matches": (q) => `fetch logs, ${at(q)}
| filter ${inServices(q)} | filter ${q.filter}
| summarize total=count(), first=min(timestamp), last=max(timestamp), by:{service=k8s.workload.name}`,
    ...config.person_pattern && {
      affected: (q) => `fetch logs, ${at(q)}
| filter ${inServices(q)}
| parse content, ${text(config.person_pattern)}
| fieldsAdd hit=${q.text.split("||").map((t) => `matchesPhrase(content, ${text(t.trim())})`).join(" or ")}, good=${q.success ? `matchesPhrase(content, ${text(q.success)})` : "false"}
| summarize hits=countIf(hit), good=countIf(good), person=takeAny(person), first=min(timestamp), last=max(timestamp), by:{key=coalesce(trace_id, toString(person), "")}
| summarize total=countIf(hits>0), first=min(if(hits>0,first)), last=max(if(hits>0,last)), later=max(if(hits==0,last)), done=max(if(good>0,last)), by:{person}
| filter total>0 | sort total desc`
    },
    trace: (q) => `fetch spans, ${at(q)}
| filter trace.id == ${text(q.trace)}
| fields time=start_time, service=k8s.workload.name, span=span.name, endpoint=endpoint.name, status=http.response.status_code, failed=request.is_failed, ms=toLong(duration)/1000000.0
| sort time asc | limit 200`,
    events: (q) => `fetch events, ${at(q)}
| filter event.kind == "DAVIS_EVENT" and in(dt.service.name, ${list(q.targets)})
| summarize total=count(), first=min(event.start), by:{service=dt.service.name, type=event.type, name=event.name, status=event.status}
| sort first desc | limit 40`,
    problems: () => `fetch events, from:now()-24h
| filter event.kind == "DAVIS_PROBLEM"
| sort timestamp desc | dedup display_id | filter event.status == "ACTIVE"
| fields id=display_id, name=event.name, first=event.start | limit 40`,
    traffic: (q) => `timeseries {total=sum(dt.service.request.count), received=sum(dt.kubernetes.pod.network_received_data)}, union:true, interval:1m, ${at(q)}
| fieldsAdd row=iCollectArray(record(t=timeframe[start]+iIndex()*interval, a=total[], b=received[]))
| expand row | fields time=row[t], total=coalesce(row[a], 0), received_mb=coalesce(row[b], 0)/1000000`,
    outbound: (q) => `${both("spans", "", `span.kind == "client" and isNull(db.system) and isNull(messaging.system) and isNotNull(server.address) and ${inServices(q)}`, q)}
${weigh}
| fieldsAdd ms=toLong(duration)/1000000.0, bad=http.response.status_code >= 500 or span.status_code == "error" or (isNull(http.response.status_code) and isNull(rpc.system))
| summarize total=${sum(now)}, base=${sum(base)}, failed=${sum(`${now} and bad`)}, base_failed=${sum(`${base} and bad`)}, p95_ms=coalesce(percentile(if(${now},ms), 95), 0), base_p95_ms=coalesce(percentile(if(${base},ms), 95), 0), by:{service=k8s.workload.name, destination=server.address}
| filter total>0 | sort total desc | limit 100`,
    "outbound-timeline": (q) => `fetch spans, ${at(q)}
| filter span.kind == "client" and isNull(db.system) and server.address == ${text(q.text)} and ${inServices(q)}
| fieldsAdd took=toLong(duration)/1000000.0, bad=http.response.status_code >= 500 or span.status_code == "error" or isNull(http.response.status_code)
| summarize total=count(), failed=countIf(bad), p50_ms=percentile(took, 50), p95_ms=percentile(took, 95), by:{time=bin(start_time, 2m)}
| sort time asc`,
    "pool-wait": (q) => `${both("spans", "", `db.operation.name == "CONNECT" and ${inServices(q)}`, q)}
| fieldsAdd took=toLong(duration)/1000000.0
| summarize total=countIf(${now} and took>1000), base=countIf(${base} and took>1000), ms=coalesce(avg(if(${now},took)), 0), base_ms=coalesce(avg(if(${base},took)), 0), by:{service=k8s.workload.name, instance=server.address}
| filter total>0 | sort total desc | limit 20`,
    queues: (q) => `${both("spans", "", `isNotNull(messaging.system) and ${inServices(q)}`, q)}
${weigh}
| fieldsAdd took=toLong(duration)/1000000.0
| summarize total=${sum(now)}, base=${sum(base)}, failed=${sum(`${now} and span.status_code == "error"`)}, ms=coalesce(avg(if(${now},took)), 0), base_ms=coalesce(avg(if(${base},took)), 0), by:{service=k8s.workload.name, system=messaging.system, queue=coalesce(messaging.destination.name, ""), role=span.kind}
| sort base desc | limit 40`,
    runtime: (q) => {
      const part = (w) => `timeseries {total=max(dt.runtime.jvm.memory.total), free=min(dt.runtime.jvm.memory.free), lim=max(dt.runtime.jvm.memory.max), pause=max(dt.runtime.jvm.gc.suspension_time), th=max(dt.runtime.jvm.threads.count)}, by:{k8s.workload.name}, filter:{${inServices(q)}}, ${at(w)}`;
      return `${part(q)}
| fields service=k8s.workload.name, heap_pct=100.0*arrayMax(total)/arrayMax(lim), pause_pct=arrayMax(pause), threads=arrayMax(th)
| lookup [${part(q.base)} | fields service=k8s.workload.name, base_pause_pct=arrayMax(pause), base_threads=arrayMax(th)], sourceField:service, lookupField:service, fields:{base_pause_pct, base_threads}`;
    },
    network: (q) => {
      const part = (w) => `timeseries {again=sum(dt.process.network.packets.re_tx_aggr), tx=sum(dt.process.network.packets.tx), rs=sum(dt.process.network.sessions.reset_aggr), late=sum(dt.process.network.sessions.timeout_aggr), rt=avg(dt.process.network.round_trip)}, by:{dt.entity.process_group}, ${at(w)}
| fieldsAdd service=entityName(dt.entity.process_group) | filter in(service, ${list(q.targets)})
| summarize again=sum(arraySum(again)), tx=sum(arraySum(tx)), rs=sum(arraySum(rs)), late=sum(arraySum(late)), rt=avg(arrayAvg(rt)), by:{service}`;
      return `${part(q)}
| fields service, resent_pct=100.0*again/tx, resets=rs, timeouts=late, round_trip_ms=rt
| lookup [${part(q.base)} | fields service, base_resent_pct=100.0*again/tx, base_round_trip_ms=rt], sourceField:service, lookupField:service, fields:{base_resent_pct, base_round_trip_ms}`;
    },
    nodes: (q) => `timeseries c=max(dt.kubernetes.node.conditions), by:{k8s.node.name, node_condition, condition_status}, ${at(q)}
| filter arrayMax(c) > 0 and ((node_condition == "Ready" and condition_status == "false") or (node_condition != "Ready" and condition_status == "true"))
| fields node=k8s.node.name, condition=node_condition, first=timeframe[start] | limit 20`,
    resources: (q) => `timeseries {mem=max(dt.kubernetes.container.memory_working_set), lim=max(dt.kubernetes.container.limits_memory), cpu=max(dt.kubernetes.container.cpu_usage), top=max(dt.kubernetes.container.limits_cpu), used=sum(dt.kubernetes.container.cpu_usage), held=sum(dt.kubernetes.container.cpu_throttled, default:0)}, union:true, by:{k8s.workload.name}, filter:{${inServices(q)}}, ${at(q)}
| fields service=k8s.workload.name, memory_pct=100.0*arrayMax(mem)/arrayMax(lim), cpu_millicores=arrayMax(cpu), cpu_pct=100.0*arrayMax(cpu)/arrayMax(top), throttled_pct=100.0*arraySum(held)/arraySum(used), saturated_since=coalesce(toString(arrayFirst(arrayRemoveNulls(iCollectArray(if(cpu[] >= 0.85*top[], timeframe[start]+iIndex()*interval))))), "")
| lookup [timeseries k=sum(dt.kubernetes.container.oom_kills), by:{k8s.workload.name}, filter:{${inServices(q)}}, ${at(q)} | fields service=k8s.workload.name, oom_kills=arraySum(k)], sourceField:service, lookupField:service, fields:{oom_kills}
| fieldsAdd oom_kills=coalesce(oom_kills, 0)
| lookup [timeseries r=sum(dt.kubernetes.container.restarts), by:{k8s.workload.name}, filter:{${inServices(q)}}, ${at(q)} | fields service=k8s.workload.name, restarts=arraySum(r)], sourceField:service, lookupField:service, fields:{restarts}
| fieldsAdd restarts=coalesce(restarts, 0)`,
    pods: (q) => `smartscapeNodes K8S_POD | filter ${inServices(q)} | fields service=k8s.workload.name, pod=name, object=k8s.object | limit 100`,
    deployments: (q) => `fetch spans, ${back(q.to, 1)}, samplingRatio:100
| filter ${inServices(q)} and request.is_root_span == true
| summarize first=min(start_time), last=max(start_time), by:{service=k8s.workload.name, version=container.image.version}
| sort first desc`,
    ...prefix2 && {
      owner: (q) => `${owners(q)} and in(dt.service.name, ${list(q.targets)})
| expand entity_tags | filter startsWith(entity_tags, ${text(prefix2)})
| summarize c=count(), by:{service=dt.service.name, owner=substring(entity_tags, from:${prefix2.length})}`,
      owned: (q) => `${owners(q)}
| expand entity_tags | filter ${q.owner ? `entity_tags == ${text(prefix2 + q.owner)}` : `startsWith(entity_tags, ${text(prefix2)})`}
| summarize services=countDistinct(dt.service.name), by:{owner=substring(entity_tags, from:${prefix2.length})${q.owner ? ", service=dt.service.name" : ""}}
| sort services desc | limit 300`
    },
    find: (q) => `${deployed} | filter contains(name, ${text(q.text)}) | summarize c=count(), by:{service=name} | sort service asc | limit 200`,
    routes: (q) => `${both("spans", "", `request.is_root_span == true and isNotNull(http.route) and ${inServices(q)}`, q)}
| fieldsAdd ip=${ip}, code=http.response.status_code
${weigh}
| summarize ${counts}, base4xx=${sum(`${base} and code>=400 and code<500`)}, base5xx=${sum(`${base} and code>=500`)}, ips=countDistinct(if(${now},ip)), by:{service=k8s.workload.name, method=http.request.method, route=http.route}
| filter samples>=20 and (total>2*base+30 or s4xx>2*base4xx+30 or s5xx>2*base5xx+30)
| sort total desc | limit 25`,
    clients: (q) => `${both("spans", "", `request.is_root_span == true and isNotNull(${agent}) and ${inServices(q)}`, q)}
| fieldsAdd client=substring(${agent}, from:0, to:200), ip=${ip}, code=http.response.status_code
${weigh}
| summarize ${counts}, ips=countDistinct(if(${now},ip)), routes=countDistinct(if(${now},http.route)), route=takeAny(if(${now},http.route)), by:{client}
| filter samples>=20 and total>5*base
| sort total desc | limit 15`,
    probing: (q) => `fetch spans, ${at(q)}
| filter request.is_root_span == true${q.workloads.length ? ` and ${inServices(q)}` : ""}
| filter ${anyCase("url.path", [";", ...bypasses, ...probes, "actuator", ...payloads])} or ${anyCase(agent, ["${", "() {", ...scanners])}
| fieldsAdd ua=coalesce(${agent}, ""), p=lower(coalesce(url.path, ""))
| fieldsAdd health=(${contains("ua", ["GoogleHC", "kube-probe"])}) and (${healthPaths.map((path) => `endsWith(p, ${text(path)})`).join(" or ")})
| fieldsAdd bypass=contains(replaceString(p, ";jsessionid", ""), ";") or ${contains("p", bypasses)}
| fieldsAdd probe=${contains("p", probes)} or (contains(p, "actuator") and not contains(p, "actuator/health") and not contains(p, "actuator/prometheus") and not health)
| fieldsAdd payload=${contains("p", payloads)} or contains(ua, "\${") or contains(ua, "() {")
| fieldsAdd scanner=${scanners.map((s) => `matchesPhrase(ua, ${text(s)})`).join(" or ")}
| filter bypass or probe or payload or scanner
| fieldsAdd kind=if(payload, "payload", else:if(bypass, "bypass", else:if(scanner, "escaner", else:"sondeo")))
${weigh}
| summarize samples=count(), total=sum(n), routes=countDistinct(p), ips=countDistinct(${ip}), examples=arraySlice(collectDistinct(substring(p, from:0, to:80)), from:0, to:5), by:{service=k8s.workload.name, kind, status=http.response.status_code, client=substring(ua, from:0, to:200)}
| fieldsAdd first=if(kind=="bypass", 0, else:1)
| sort first asc, total desc | limit 60`,
    "ip-concentration": (q) => `${roots(q, `${inServices(q)} and http.route == ${text(q.route)}`)}
${weigh}
| summarize c=sum(n), by:{service=k8s.workload.name, ip=${ip}}
| summarize ips=count(), total=sum(c), p50=percentile(c, 50), max=max(c), by:{service}`,
    "legit-impact": (q) => `${roots(q, inServices(q))}
| fieldsAdd suspicious=coalesce(${byClient(q)}, false), code=http.response.status_code
${weigh}
| summarize suspect=${sum("suspicious")}, suspect_ok=${sum("suspicious and code<300")}, rest=${sum("not suspicious")}, rest_5xx=${sum("not suspicious and code>=500")}, rest_p95_ms=toLong(percentile(if(not suspicious, duration), 95))/1000000.0, by:{time=bin(start_time, ${step(q)})}
| sort time asc`,
    trail: (q) => `${roots(q, byClient(q))}
${weigh}
| summarize total=sum(n), ok=${sum("http.response.status_code<300")}, ips=countDistinct(${ip}), first=min(start_time), last=max(start_time), by:{service=k8s.workload.name, method=http.request.method, route=coalesce(http.route, url.path)}
| sort total desc | limit 40`,
    enumeration: (q) => `${roots(q, `${inServices(q)} and contains(http.route, "{") and isNotNull(${ip})`)}
| fieldsAdd code=http.response.status_code
${weigh}
| summarize total=sum(n), resources=countDistinct(url.path), ok=${sum("code<300")}, s401_403=${sum("code==401 or code==403")}, s404=${sum("code==404")}, by:{service=k8s.workload.name, route=http.route, ip=${ip}}
| filter resources >= 30 | sort resources desc | limit 15`,
    "auth-errors": (q) => authErrors[q.security.auth_system](q),
    destinations: (q) => `${both("spans", ", samplingRatio:10", 'span.kind == "client" and isNull(db.system) and contains(server.address, ".")', q)}
| filterOut startsWith(server.address, "10.") or endsWith(server.address, ".local") or contains(server.address, ".googleapis.com")
${weighSample}
| summarize samples=countIf(${now}), total=${sum(now)}, base=${sum(base)}, services=countDistinct(if(${now}, k8s.workload.name)), service=takeAny(if(${now}, k8s.workload.name)), by:{destination=server.address}
| filter total > 0 and base == 0 | sort total desc | limit 25`,
    images: (q) => `smartscapeNodes CONTAINER
| filterOut isNull(container.image.name) or iAny(startsWith(container.image.name, ${list(q.security.trusted_images)}[]))
| summarize containers=count(), first=min(lifetime[start]), by:{namespace=k8s.namespace.name, service=k8s.workload.name, image=container.image.name}
| sort first desc | limit 40`,
    "node-access": (q) => `smartscapeNodes K8S_POD
| filterOut in(k8s.namespace.name, ${list(q.security.system_namespaces ?? [""])})
| filter ${contains("k8s.object", ['"privileged":true', '"hostNetwork":true', '"hostPID":true', '"hostPath"', "SYS_ADMIN"])}
| summarize pods=count(), first=min(lifetime[start]), by:{namespace=k8s.namespace.name, service=k8s.workload.name}
| sort first desc | limit 40`,
    "load-balancers": () => `smartscapeNodes K8S_SERVICE
| filter contains(k8s.object, "\\"type\\":\\"LoadBalancer\\"")
| fields namespace=k8s.namespace.name, name, internal=contains(k8s.object, "Internal"), first=lifetime[start]
| sort first desc | limit 40`,
    "cluster-changes": (q) => `fetch events, ${at(q)}
| filter event.kind == "DAVIS_EVENT" and in(event.provider, array("KUBERNETES_EVENT", "KUBERNETES_INFERRED_EVENT"))${q.workloads.length ? ` and ${inServices(q)}` : ""}
| filter contains(event.name, "Deployment spec change") or contains(event.name, "failed liveness probe") or contains(event.name, "OOMKilled") or contains(event.name, "Back-off restarting") or contains(event.name, "Error creating: pods") or contains(event.name, "FailedScheduling") or contains(event.name, "Insufficient") or contains(event.name, "forbidden") or contains(event.name, "ImagePull")
| summarize total=count(), first=min(timestamp), by:{namespace=k8s.namespace.name, service=k8s.workload.name, event=substring(if(contains(event.name, "Deployment spec change"), concat(event.name, ": ", event.description), else:event.name), from:0, to:140)}
| sort first desc | limit 30`,
    "network-spikes": (q) => `timeseries tx=sum(dt.kubernetes.pod.network_transmitted_data), by:{k8s.namespace.name, k8s.workload.name}, ${at(q)}, interval:5m
| append [timeseries b=sum(dt.kubernetes.pod.network_transmitted_data), by:{k8s.namespace.name, k8s.workload.name}, ${at(q.base)}, interval:5m]
| summarize sent_mb=sum(arraySum(tx))/1000000, base_mb=sum(arraySum(b))/1000000, by:{namespace=k8s.namespace.name, service=k8s.workload.name}
| filter sent_mb > 50 and sent_mb > 3*coalesce(base_mb, 0) | sort sent_mb desc | limit 20`,
    "cpu-spikes": (q) => `timeseries cpu=avg(dt.kubernetes.container.cpu_usage), by:{k8s.namespace.name, k8s.workload.name}, ${at(q)}, interval:5m
| append [timeseries b=avg(dt.kubernetes.container.cpu_usage), by:{k8s.namespace.name, k8s.workload.name}, ${at(q.base)}, interval:5m]
| summarize cpu_millicores=sum(arrayAvg(cpu)), base_millicores=sum(arrayAvg(b)), by:{namespace=k8s.namespace.name, service=k8s.workload.name}
| filter cpu_millicores > 100 and cpu_millicores > 3*coalesce(base_millicores, 0) | sort cpu_millicores desc | limit 20`
  };
}
function podState({ object, ...row }) {
  const { status: status3 = {} } = JSON.parse(String(object));
  const containers = status3.containerStatuses ?? [];
  const waiting = containers.map((c) => c.state?.waiting?.reason).find(Boolean);
  const ended = containers.map((c) => c.lastState?.terminated).find(Boolean);
  const reason = ended?.exitCode === 137 && ended.reason !== "OOMKilled" ? "terminado a la fuerza, no por memoria" : ended?.reason;
  return {
    ...row,
    phase: waiting ?? status3.phase,
    restarts: containers.reduce((n3, c) => n3 + c.restartCount, 0),
    last_exit: ended && `${reason} (c\xF3digo ${ended.exitCode}) ${ended.finishedAt}`,
    started: status3.startTime
  };
}
var shape = {
  "error-signatures": groupSignatures,
  pods: (rows) => rows.map(podState)
};
var dynatraceAccess = {
  tools: [{ command: "dtctl", brew: "dtctl", windows: ["powershell", "-NoProfile", "-Command", "irm https://raw.githubusercontent.com/Dynatrace/dtctl/main/install.ps1 | iex"], url: "https://github.com/Dynatrace/dtctl/releases" }],
  ready: ({ context: context2 }) => ["dtctl", "auth", "whoami", "--context", context2, "--plain"],
  login: ({ context: context2, environment: environment2 }) => ["dtctl", "auth", "login", "--context", context2, "--environment", environment2],
  prepare: ({ context: context2 }) => ["dtctl", "config", "set-context", context2, "--safety-level", "readonly"]
};
var needsClient = ["endpoints", "routes", "clients", "probing", "ip-concentration", "legit-impact", "trail", "enumeration"];
function dynatrace(config, security, exec = promisify2(execFile2)) {
  const known2 = queries(config);
  const supports = (operation) => {
    if (!known2[operation]) return false;
    if (needsClient.includes(operation)) return Boolean(config.client_ip_field && config.user_agent_field);
    if (operation === "auth-errors") return Boolean(security.auth_workload && authErrors[security.auth_system ?? ""]);
    return operation !== "images" || Boolean(security.trusted_images?.length);
  };
  async function run(dql, gb, rows, window2) {
    const args = ["query", dql, "--context", config.context, "--plain", "--no-agent", "--typed", "-o", "json", "--metadata=scannedBytes,notifications", "--default-scan-limit-gbytes", String(gb), "--max-result-records", String(rows)];
    if (window2) args.push("--default-timeframe-start", window2.from, "--default-timeframe-end", window2.to);
    try {
      const { stdout } = await exec("dtctl", args, { maxBuffer: 1 << 28 });
      const { records: records2, metadata = {} } = JSON.parse(stdout);
      const incomplete = (metadata.notifications ?? []).some((n3) => n3.notificationType === "SCAN_LIMIT_GBYTES");
      return { rows: records2 ?? [], scanned_gb: Number(metadata.scannedBytes ?? 0) / 1e9, incomplete };
    } catch (error) {
      const detail = error.stderr || error.message;
      throw new UserError(`Fall\xF3 la consulta de telemetr\xEDa: ${detail.trim().split("\n").slice(0, 3).join(" ")}`);
    }
  }
  return {
    language: 'DQL. Ejemplo: fetch logs | filter k8s.workload.name == "x" | summarize total=count(), by:{loglevel}',
    supports,
    async run(operation, query) {
      const result = await run(known2[operation](query), query.gb, operation === "affected" ? 1e5 : 5e3);
      return { ...result, rows: shape[operation]?.(result.rows) ?? result.rows };
    },
    raw(dql, window2, gb, rows) {
      if (/scanLimitGBytes/i.test(dql)) throw new UserError("Quita scanLimitGBytes: el tope lo pone la organizaci\xF3n");
      return run(dql, gb, rows, window2);
    },
    async workloads() {
      const { rows } = await run(`${deployed} | fields name | limit 5000`, 1, 5e3);
      return rows.map((r) => String(r.name));
    }
  };
}

// src/network/cloudflare.ts
import { createHash as createHash3 } from "node:crypto";
import { existsSync as existsSync4, mkdirSync as mkdirSync3, readdirSync as readdirSync3, readFileSync as readFileSync5, rmSync as rmSync2, statSync as statSync2, writeFileSync as writeFileSync4 } from "node:fs";
import { join as join5 } from "node:path";

// src/network/cloudflare.json
var cloudflare_default = {
  reviewed: "2026-12-23",
  docs: "https://developers.cloudflare.com/analytics/graphql-api/",
  queries: {
    traffic: {
      dataset: "httpRequestsAdaptiveGroups",
      plan: "todos",
      cost: "bajo",
      order: "datetimeFiveMinutes_ASC",
      limit: 1e3,
      eyeball: true,
      select: { time: "dimensions.datetimeFiveMinutes", total: "count", sample: "avg.sampleInterval" },
      undocumented: ["dimensions.datetimeFiveMinutes"]
    },
    outcomes: {
      dataset: "httpRequestsAdaptiveGroups",
      plan: "todos",
      cost: "bajo",
      order: "count_DESC",
      limit: 100,
      eyeball: true,
      select: { action: "dimensions.securityAction", source: "dimensions.securitySource", total: "count", sample: "avg.sampleInterval" },
      undocumented: []
    },
    statuses: {
      dataset: "httpRequestsAdaptiveGroups",
      plan: "todos",
      cost: "bajo",
      order: "count_DESC",
      limit: 100,
      eyeball: true,
      select: { edge: "dimensions.edgeResponseStatus", origin: "dimensions.originResponseStatus", total: "count", sample: "avg.sampleInterval" },
      optional: ["origin"],
      undocumented: ["dimensions.originResponseStatus"]
    },
    top: {
      dataset: "httpRequestsAdaptiveGroups",
      plan: "todos",
      cost: "medio",
      order: "count_DESC",
      limit: 15,
      eyeball: true,
      select: { value: "dimensions.$by", total: "count", sample: "avg.sampleInterval" },
      undocumented: ["dimensions.clientAsn", "dimensions.userAgent"]
    },
    "events-summary": {
      dataset: "firewallEventsAdaptiveGroups",
      plan: "de pago",
      cost: "medio",
      order: "count_DESC",
      limit: 50,
      fallback: "events",
      select: { action: "dimensions.action", source: "dimensions.source", rule: "dimensions.ruleId", total: "count", sample: "avg.sampleInterval" },
      optional: ["rule"],
      undocumented: ["dimensions.action", "dimensions.source", "dimensions.ruleId"]
    },
    events: {
      dataset: "firewallEventsAdaptive",
      plan: "todos",
      cost: "medio",
      order: "datetime_DESC",
      limit: 100,
      select: { time: "datetime", action: "action", source: "source", rule: "ruleId", ip: "clientIP", asn: "clientAsn", country: "clientCountryName", host: "clientRequestHTTPHost", route: "clientRequestPath", client: "userAgent", ray: "rayName" },
      optional: ["rule", "ray"],
      undocumented: ["ruleId", "rayName"]
    },
    ray: {
      dataset: "firewallEventsAdaptive",
      plan: "todos",
      cost: "bajo",
      order: "datetime_DESC",
      limit: 10,
      select: { time: "datetime", action: "action", source: "source", rule: "ruleId", ip: "clientIP", host: "clientRequestHTTPHost", route: "clientRequestPath", client: "userAgent", ray: "rayName" },
      optional: ["rule"],
      undocumented: ["ruleId", "rayName"]
    }
  },
  filters: { host: "clientRequestHTTPHost", route: "clientRequestPath", ip: "clientIP", client: "userAgent", ray: "rayName", action: { httpRequestsAdaptiveGroups: "securityAction", default: "action" } },
  by: { ip: "clientIP", asn: "clientAsn", country: "clientCountryName", host: "clientRequestHTTPHost", route: "clientRequestPath", client: "userAgent" }
};

// src/network/port.ts
var gapLines = (gaps) => gaps.map((g) => `${g.what}: ${g.why}. ${g.detail}${g.alternative ? `. Se us\xF3 ${g.alternative}` : ""}`);
var NetworkError = class extends UserError {
  why;
  constructor(why, message) {
    super(message);
    this.why = why;
  }
};
var define2 = (operations2) => operations2;
var networkOperations = define2({
  traffic: { about: "Peticiones de clientes en el borde, cada 5 minutos, frente a la l\xEDnea base.", read: "Un pico frente a la base es una anomal\xEDa; no dice si se bloque\xF3.", limits: "Es una estimaci\xF3n si hay muestreo.", accepts: ["host", "route"], compares: true, columns: { zone: "exact", time: "time", total: "number", base: "number", sample: "number" } },
  outcomes: { about: "Qu\xE9 hizo el borde con las peticiones: acci\xF3n y producto de seguridad. Sin acci\xF3n, sigui\xF3 su camino.", read: "Compara lo bloqueado con lo que pas\xF3. Lo bloqueado no aparece en la telemetr\xEDa de los servicios.", limits: "Solo cuenta la regla que termin\xF3 la petici\xF3n.", accepts: ["host", "route", "ip", "client"], compares: true, columns: { zone: "exact", action: "exact", source: "exact", total: "number", base: "number", sample: "number" } },
  statuses: { about: "C\xF3digos que respondi\xF3 el borde y, si est\xE1 disponible, los del origen.", read: "Un c\xF3digo del origen indica que la petici\xF3n lleg\xF3. 0 o vac\xEDo no lo prueba: puede ser cach\xE9 o bloqueo.", limits: "El c\xF3digo del origen puede no estar disponible.", accepts: ["host", "route", "ip", "client"], compares: true, columns: { zone: "exact", edge: "exact", origin: "exact", total: "number", base: "number", sample: "number" } },
  top: { about: "Los valores con m\xE1s peticiones. --by lleva ip, asn, country, host, route o client.", read: "Pocos valores con mucho volumen se\xF1alan al atacante; muchos con poco, un ataque repartido.", limits: "Un NAT puede juntar a muchas personas en una IP.", needs: ["by"], accepts: ["host", "route", "ip", "client", "action"], compares: true, columns: { zone: "exact", value: "text", total: "number", base: "number", sample: "number" } },
  "events-summary": { about: "Eventos de seguridad por acci\xF3n, producto y regla. Si la zona no lo ofrece, usa una muestra.", read: "Bloqueos en rutas leg\xEDtimas apuntan a un falso positivo.", limits: "Un evento no es una petici\xF3n: una sola puede generar varios.", accepts: ["host", "route", "ip", "client", "action"], columns: { zone: "exact", action: "exact", source: "exact", rule: "exact", total: "number", sample: "number" } },
  events: { about: "Muestra de los \xFAltimos eventos de seguridad.", read: "Sirve para ver ejemplos y Ray ID, no para dar vol\xFAmenes.", limits: "Es una muestra de hasta 100. La ruta y el cliente los escribe quien ataca.", accepts: ["host", "route", "ip", "client", "action"], columns: { zone: "exact", time: "time", action: "exact", source: "exact", rule: "exact", ip: "text", asn: "exact", country: "exact", host: "exact", route: "text", client: "text", ray: "exact" } },
  ray: { about: "Eventos de seguridad de una petici\xF3n, por su Ray ID.", read: "Si aparece, dice qu\xE9 hizo el borde con ella.", limits: "No encontrarlo no prueba nada: puede haber muestreo. Un Ray ID puede repetirse.", needs: ["ray"], columns: { zone: "exact", time: "time", action: "exact", source: "exact", rule: "exact", ip: "text", host: "exact", route: "text", client: "text", ray: "exact" } }
});

// src/network/cloudflare.ts
var endpoint = "https://api.cloudflare.com/client/v4/graphql";
var specs = cloudflare_default.queries;
var dayMs = 864e5;
var hourMs = 36e5;
var text2 = (value) => JSON.stringify(value);
var known = [...new Set(Object.values(specs).map((s) => s.dataset))];
var settled2 = 10 * 6e4;
var rules = [
  [/does not have access to the path/i, "plan o permiso", "la zona no ofrece ese dato, o el token no alcanza"],
  [/not authorized|authentication|permission/i, "permiso", "el token no tiene acceso a esa zona"],
  [/older than/i, "retenci\xF3n", "la ventana es m\xE1s antigua de lo que guarda la zona"],
  [/time range is too large|number of fields|limit must be/i, "l\xEDmite de la fuente", "la consulta supera los l\xEDmites de la zona"],
  [/unknown (field|arg|enum)|error parsing|scalar field|object field|contains error/i, "cambio de esquema", "un campo ya no existe o cambi\xF3: marca la consulta para revisi\xF3n"],
  [/rate limit|budget|too many|excessive resources/i, "error temporal", "se agot\xF3 la cuota de la API: espera 5 minutos o reduce la consulta"]
];
function explain(status3, message) {
  if (status3 === 401) return new NetworkError("permiso", "El token falta, venci\xF3 o no es v\xE1lido. Renu\xE9valo con network login");
  const rule = rules.find(([pattern]) => pattern.test(message));
  if (rule) return new NetworkError(rule[1], `${rule[2]} (${status3}: ${message.slice(0, 160)})`);
  if (status3 === 403) return new NetworkError("plan o permiso", `acceso denegado, sin distinguir la causa (403: ${message.slice(0, 160)})`);
  if (status3 === 429) return new NetworkError("error temporal", "se agot\xF3 la cuota de la API: espera 5 minutos o reduce la consulta");
  return new NetworkError("error temporal", `la API respondi\xF3 ${status3}: ${message.slice(0, 160)}`);
}
function readOnly(query) {
  const bare = query.replace(/"(?:\\.|[^"\\])*"/g, '""').replace(/#[^\n]*/g, "");
  if (/\b(mutation|subscription)\b/i.test(bare)) throw new UserError("Solo se permiten consultas de lectura");
}
var unwrap = (type) => type?.ofType ? unwrap(type.ofType) : type?.name;
function condense(schema) {
  const types = new Map(schema.types.map((t) => [t.name, t]));
  const child = (type, field2) => unwrap(types.get(type)?.fields?.find((f) => f.name === field2)?.type);
  const zone = types.get(child(child(schema.queryType.name, "viewer"), "zones"));
  return Object.fromEntries((zone?.fields ?? []).filter((f) => f.name !== "settings" && !f.isDeprecated).map((f) => {
    const fields2 = types.get(unwrap(f.type))?.fields ?? [];
    const nested = Object.fromEntries(fields2.flatMap((s) => types.get(unwrap(s.type))?.fields ? [[s.name, types.get(unwrap(s.type)).fields.map((x) => x.name)]] : []));
    const filter = types.get(unwrap(f.args?.find((a) => a.name === "filter")?.type))?.inputFields?.map((i) => i.name) ?? [];
    return [f.name, { about: String(f.description ?? "").slice(0, 200), fields: fields2.map((s) => s.name), nested, filter }];
  }));
}
var typeRef = "name ofType { name ofType { name ofType { name ofType { name } } } }";
var introspection = `{ __schema { queryType { name } types { name fields { name description isDeprecated type { ${typeRef} } args { name type { ${typeRef} } } } inputFields { name } } } }`;
function cloudflare(config, deps) {
  const { fetch: send = fetch, wait = (ms) => new Promise((done) => setTimeout(done, ms)), now: now2 = Date.now } = deps;
  function stored(key, lifetime4) {
    const file3 = join5(deps.dir, `${createHash3("sha256").update(JSON.stringify(key)).digest("hex").slice(0, 24)}.json`);
    if (existsSync4(file3) && now2() - statSync2(file3).mtimeMs < lifetime4) return JSON.parse(readFileSync5(file3, "utf8"));
  }
  function store(key, value) {
    mkdirSync3(deps.dir, { recursive: true, mode: 448 });
    for (const old of readdirSync3(deps.dir).map((f) => join5(deps.dir, f))) if (now2() - statSync2(old).mtimeMs > 7 * dayMs) rmSync2(old, { force: true });
    writeFileSync4(join5(deps.dir, `${createHash3("sha256").update(JSON.stringify(key)).digest("hex").slice(0, 24)}.json`), JSON.stringify(value), { mode: 384 });
  }
  async function once(query, token) {
    const clean2 = (message2) => message2.replaceAll(token, "[token]");
    let response;
    try {
      response = await send(endpoint, { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json", accept: "application/json" }, body: JSON.stringify({ query }), signal: AbortSignal.timeout(2e4) });
    } catch (error) {
      return { failed: new NetworkError("error temporal", `no se pudo conectar con la API: ${clean2(error.message)}`) };
    }
    const body3 = await response.json().catch(() => ({}));
    const message = body3.errors?.map((e) => e.message).join("; ") ?? "";
    if (response.ok && !message) return { data: body3.data };
    const failed = explain(response.status, clean2(message));
    if (response.status === 500 || response.status === 503) return { failed };
    throw failed;
  }
  async function call(query, kind = "consulta") {
    readOnly(query);
    const token = deps.token();
    for (let attempt4 = 0; ; attempt4++) {
      deps.spend?.(kind);
      const { data, failed } = await once(query, token);
      if (!failed) return data;
      if (attempt4 === 2) throw failed;
      await wait(500 * 4 ** attempt4);
    }
  }
  let shape3;
  const datasets = () => shape3 ??= (async () => {
    const saved = stored("schema", dayMs);
    if (saved) return saved;
    try {
      const found = condense((await call(introspection)).__schema);
      if (!Object.keys(found).length) return void 0;
      store("schema", found);
      return found;
    } catch (error) {
      if (error instanceof NetworkError && error.why === "permiso") throw error;
      return void 0;
    }
  })();
  const limitsOf = /* @__PURE__ */ new Map();
  function limits2(zone) {
    if (!limitsOf.has(zone.id)) limitsOf.set(zone.id, (async () => {
      const key = ["settings", zone.id];
      const saved = stored(key, dayMs);
      if (saved) return saved;
      const wanted = "enabled maxDuration maxNumberOfFields maxPageSize notOlderThan";
      const data = await call(`{ viewer { zones(filter: { zoneTag: ${text2(zone.id)} }) { settings { ${known.map((d) => `${d} { ${wanted} }`).join(" ")} } } } }`);
      const found = data?.viewer?.zones?.[0]?.settings;
      if (!found) throw new NetworkError("permiso", "el token no ve esa zona, o el id no existe");
      store(key, found);
      return found;
    })());
    return limitsOf.get(zone.id);
  }
  function has(dataset, path, undocumented) {
    if (!dataset) return !undocumented.includes(path);
    const [head, leaf] = path.split(".");
    return leaf ? Boolean(dataset.nested[head]?.includes(leaf)) : dataset.fields.includes(head);
  }
  const filterField = (param, dataset) => {
    const field2 = cloudflare_default.filters[param];
    return typeof field2 === "string" ? field2 : field2[dataset] ?? field2.default;
  };
  function body2(select) {
    const groups2 = Object.groupBy([...new Set(Object.values(select))], (p) => p.includes(".") ? p.split(".")[0] : "");
    return Object.entries(groups2).map(([head, paths]) => head ? `${head} { ${paths.map((p) => p.split(".")[1]).join(" ")} }` : paths.join(" ")).join(" ");
  }
  function node(alias, spec, select, query, window2, page) {
    const filters = [`datetime_geq: ${text2(window2.from)}`, `datetime_lt: ${text2(window2.to)}`, ...spec.eyeball ? ['requestSource: "eyeball"'] : [], ...["host", "route", "ip", "client", "action", "ray"].filter((p) => query[p]).map((p) => `${filterField(p, spec.dataset)}: ${text2(p === "ray" ? query[p].replace(/-[A-Z]{3}$/i, "") : query[p])}`)];
    return `${alias}: ${spec.dataset}(limit: ${Math.min(spec.limit, page)}, orderBy: [${spec.order}], filter: { ${filters.join(", ")} }) { ${body2(select)} }`;
  }
  const pick2 = (row, path) => path.split(".").reduce((value, key) => value?.[key], row);
  async function one(operation, query, zone) {
    const { columns: columns2, compares } = networkOperations[operation];
    const key = [operation, zone.id, { ...query, zone: void 0, services: void 0 }];
    const saved = stored(key, Date.parse(query.to) > now2() - settled2 ? 6e4 : 7 * dayMs);
    if (saved) return { ...saved, cached: true };
    const spec = specs[operation];
    const gaps = [];
    const [shapes, allowed] = await Promise.all([datasets(), limits2(zone)]);
    const cap = allowed[spec.dataset];
    const what = `${operation} en ${zone.name}`;
    if (cap && !cap.enabled) {
      if (spec.fallback) {
        const sample = await one(spec.fallback, query, zone);
        const counted = Object.values(Object.groupBy(sample.rows, (r) => JSON.stringify([r.action, r.source, r.rule]))).map((g) => ({ zone: zone.name, action: g[0].action, source: g[0].source, rule: g[0].rule, total: g.length }));
        return { rows: counted, gaps: [...sample.gaps, { what, why: "plan", detail: `la zona no tiene habilitado ${spec.dataset}`, alternative: `una muestra de ${sample.rows.length} eventos: sirve para ver acciones y reglas, no el volumen` }], sampled: 0, cached: false };
      }
      throw new NetworkError("plan", `la zona ${zone.name} no tiene habilitado ${spec.dataset}`);
    }
    if (cap && now2() - Date.parse(query.from) > cap.notOlderThan * 1e3) throw new NetworkError("retenci\xF3n", `la zona ${zone.name} guarda ${Math.floor(cap.notOlderThan / 86400)} d\xEDas de este dato`);
    if (cap && Date.parse(query.to) - Date.parse(query.from) > cap.maxDuration * 1e3) throw new NetworkError("l\xEDmite de la fuente", `la zona ${zone.name} permite ventanas de hasta ${Math.floor(cap.maxDuration / 3600)} horas`);
    const dataset = shapes?.[spec.dataset];
    if (shapes && !dataset) throw new NetworkError("cambio de esquema", `la API ya no ofrece ${spec.dataset}`);
    const select = {};
    for (const [name2, raw] of Object.entries(spec.select)) {
      const path = raw.replace("$by", cloudflare_default.by[query.by ?? ""] ?? "");
      if (has(dataset, path, spec.undocumented)) select[name2] = path;
      else if (spec.optional?.includes(name2) || name2 === "sample") gaps.push({ what: `${name2} de ${what}`, why: "cambio de esquema", detail: dataset ? `la API no ofrece ${path}` : `no se pudo comprobar que exista ${path}` });
      else if (dataset || !spec.undocumented.includes(path)) throw new NetworkError("cambio de esquema", `la API no ofrece ${path} en ${spec.dataset}`);
      else select[name2] = path;
    }
    const lost = ["host", "route", "ip", "client", "action", "ray"].filter((p) => query[p] && dataset?.filter.length && !dataset.filter.includes(filterField(p, spec.dataset)));
    if (lost.length) throw new NetworkError("cambio de esquema", `la API no permite filtrar por ${lost.join(", ")} en ${spec.dataset}`);
    const page = cap?.maxPageSize ?? spec.limit;
    const inRange = compares && query.base && (!cap || now2() - Date.parse(query.base.from) <= cap.notOlderThan * 1e3);
    if (compares && query.base && !inRange) gaps.push({ what: `l\xEDnea base de ${what}`, why: "retenci\xF3n", detail: "la l\xEDnea base es m\xE1s antigua de lo que guarda la zona" });
    const data = await call(`{ viewer { zones(filter: { zoneTag: ${text2(zone.id)} }) { ${node("now", spec, select, query, query, page)} ${inRange ? node("base", spec, select, query, query.base, page) : ""} } } }`);
    const found = data?.viewer?.zones?.[0];
    if (!found) throw new NetworkError("permiso", `el token no ve la zona ${zone.name}`);
    const read3 = (rows2 = []) => rows2.map((r) => Object.fromEntries([["zone", zone.name], ...Object.entries(select).map(([name2, path]) => [name2, pick2(r, path)])]));
    const gap2 = query.base ? Date.parse(query.from) - Date.parse(query.base.from) : 0;
    const id = (r, moved = 0) => JSON.stringify(Object.keys(select).filter((k) => !["total", "sample"].includes(k)).map((k) => k === "time" ? Date.parse(String(r[k])) + moved : r[k]));
    const usual = new Map(read3(found.base).map((r) => [id(r, gap2), r]));
    const rows = read3(found.now).map((r) => inRange ? { ...r, base: usual.get(id(r))?.total ?? 0 } : r);
    const sampled = Math.max(0, ...rows.map((r) => Number(r.sample ?? 0)));
    if (sampled > 1.5) gaps.push({ what, why: "muestreo", detail: `1 de cada ${Math.round(sampled)} peticiones, el total es una estimaci\xF3n` });
    const result = { rows: maskRows(rows, columns2), gaps, sampled, cached: false };
    store(key, result);
    return result;
  }
  function zonesFor({ host, services, zone }) {
    if (zone) return config.zones.filter((z) => z.name === zone);
    if (host) {
      const own = config.zones.filter((z) => z.hosts?.some((h) => host === h || host.endsWith(`.${h}`)));
      if (own.length) return own;
    }
    const linked2 = services?.length ? config.zones.filter((z) => z.services?.some((s) => services.includes(s))) : [];
    return linked2.length ? linked2 : config.zones;
  }
  return {
    name: "cloudflare",
    async run(operation, query) {
      if (query.by && !(query.by in cloudflare_default.by)) throw new UserError(`--by lleva ${Object.keys(cloudflare_default.by).join(", ")}`);
      const zones = zonesFor(query);
      const all = await Promise.all(zones.map((zone) => one(operation, query, zone).catch((error) => {
        if (!(error instanceof NetworkError)) throw error;
        return { rows: [], gaps: [{ what: `${operation} en ${zone.name}`, why: error.why, detail: error.message }], sampled: 0, cached: false };
      })));
      return { rows: all.flatMap((r) => r.rows), gaps: all.flatMap((r) => r.gaps), sampled: Math.max(0, ...all.map((r) => r.sampled)), cached: all.every((r) => r.cached) };
    },
    async capabilities() {
      const gaps = [];
      const rows = await Promise.all(config.zones.map(async (zone) => {
        try {
          const found = await limits2(zone);
          return known.map((dataset) => ({ zone: zone.name, dataset, enabled: Boolean(found[dataset]?.enabled), days: Math.floor((found[dataset]?.notOlderThan ?? 0) / 86400), hours: Math.floor((found[dataset]?.maxDuration ?? 0) / 3600), page: found[dataset]?.maxPageSize ?? 0 }));
        } catch (error) {
          if (!(error instanceof NetworkError)) throw error;
          gaps.push({ what: `l\xEDmites de ${zone.name}`, why: error.why, detail: error.message });
          return [];
        }
      }));
      return { rows: rows.flat(), gaps };
    },
    verify: () => Promise.all(config.zones.map(async (zone) => {
      try {
        const data = await call(`{ viewer { zones(filter: { zoneTag: ${text2(zone.id)} }) { settings { ${known[0]} { enabled } } } } }`);
        return data?.viewer?.zones?.length ? { zone: zone.name, ok: true, detail: "responde" } : { zone: zone.name, ok: false, why: "permiso", detail: "el token es v\xE1lido, pero no ve esta zona. Agr\xE9gala al token o revisa el id" };
      } catch (error) {
        if (!(error instanceof NetworkError)) throw error;
        return { zone: zone.name, ok: false, why: error.why, detail: error.message };
      }
    })),
    async explore({ dataset, select, where, limit, zone: only }, window2, kind = "exploraci\xF3n") {
      if (Date.parse(window2.to) - Date.parse(window2.from) > hourMs) throw new UserError("Una consulta nueva usa una ventana de hasta 1 hora");
      const shapes = await datasets();
      if (!shapes) throw new NetworkError("permiso", "no se pudo leer el esquema de la API: sin \xE9l no se arma una consulta nueva");
      const shaped = shapes[dataset];
      if (!shaped) throw new NetworkError("cambio de esquema", `la API no ofrece '${dataset}'. B\xFAscalo con network schema`);
      const wrong = [...Object.values(select).filter((path) => !has(shaped, path, [])), ...Object.keys(where).filter((f) => !shaped.filter.includes(f)).map((f) => `filtro ${f}`)];
      if (wrong.length) throw new NetworkError("cambio de esquema", `${dataset} no ofrece: ${wrong.join(", ")}. Tiene: ${[...shaped.fields.filter((f) => !shaped.nested[f]), ...Object.entries(shaped.nested).flatMap(([g, own]) => own.map((f) => `${g}.${f}`))].slice(0, 60).join(", ")}`);
      const rows = [];
      const gaps = [];
      for (const zone of zonesFor({ ...window2, zone: only })) {
        try {
          const data = await call(`{ viewer { zones(filter: { zoneTag: ${text2(zone.id)} }) { settings { ${dataset} { enabled maxDuration maxNumberOfFields maxPageSize notOlderThan } } } } }`, kind);
          const cap = data?.viewer?.zones?.[0]?.settings?.[dataset];
          if (!cap?.enabled) throw new NetworkError(cap ? "plan" : "permiso", cap ? `la zona no tiene habilitado ${dataset}` : "el token no ve esa zona");
          if (now2() - Date.parse(window2.from) > cap.notOlderThan * 1e3) throw new NetworkError("retenci\xF3n", `la zona guarda ${Math.floor(cap.notOlderThan / 86400)} d\xEDas de este dato`);
          const filters = [`datetime_geq: ${text2(window2.from)}`, `datetime_lt: ${text2(window2.to)}`, ...Object.entries(where).map(([name2, value]) => `${name2}: ${/(Status|Port)$/.test(name2) && /^\d+$/.test(value) ? value : text2(value)}`)];
          const found = await call(`{ viewer { zones(filter: { zoneTag: ${text2(zone.id)} }) { now: ${dataset}(limit: ${Math.min(limit, 100, cap.maxPageSize)}, filter: { ${filters.join(", ")} }) { ${body2(select)} } } } }`, kind);
          rows.push(...(found?.viewer?.zones?.[0]?.now ?? []).map((r) => Object.fromEntries([["zone", zone.name], ...Object.entries(select).map(([name2, path]) => [name2, pick2(r, path)])])));
        } catch (error) {
          if (!(error instanceof NetworkError) || error.why === "presupuesto") throw error;
          gaps.push({ what: `${dataset} en ${zone.name}`, why: error.why, detail: error.message });
        }
      }
      return { rows: maskRows(rows), gaps, sampled: 0, cached: false };
    },
    async schema(search) {
      const shapes = await datasets();
      if (!shapes) throw new NetworkError("permiso", "no se pudo leer el esquema de la API");
      const word = search.toLowerCase();
      const hits = Object.entries(shapes).flatMap(([name2, d]) => {
        const paths = [...d.fields.filter((f) => !d.nested[f]), ...Object.entries(d.nested).flatMap(([g, own2]) => own2.map((f) => `${g}.${f}`))];
        const own = paths.filter((f) => f.toLowerCase().includes(word));
        const whole2 = name2.toLowerCase().includes(word);
        return whole2 || own.length ? [`${name2}: ${(whole2 ? paths : own).slice(0, 40).join(", ")}${d.about ? ` | ${d.about}` : ""}`] : [];
      });
      return hits.length ? `${hits.slice(0, 12).join("\n")}${hits.length > 12 ? `
${hits.length - 12} m\xE1s: usa una palabra m\xE1s precisa` : ""}` : `Nada contiene '${search}'`;
    }
  };
}

// src/network/budget.ts
import { appendFileSync as appendFileSync2, existsSync as existsSync8, mkdirSync as mkdirSync5, readdirSync as readdirSync7, readFileSync as readFileSync9 } from "node:fs";
import { join as join9 } from "node:path";

// src/cost/claude-code.ts
import { existsSync as existsSync5, readdirSync as readdirSync4, readFileSync as readFileSync6 } from "node:fs";
import { join as join6 } from "node:path";
function lines(file3) {
  return readFileSync6(file3, "utf8").split("\n").flatMap((text3) => {
    try {
      return text3 ? [JSON.parse(text3)] : [];
    } catch {
      return [];
    }
  });
}
var texts = ({ message }) => typeof message?.content === "string" ? message.content : (message?.content ?? []).filter((b) => b.type === "text").map((b) => b.text).join("\n");
var asked = (l) => l.type === "user" && !l.isMeta && !l.isSidechain && l.toolUseResult === void 0 && (l.origin?.kind ?? "human") === "human" && !(Array.isArray(l.message?.content) && l.message.content.some((b) => b.type === "tool_result")) && !/^(<task-notification>|This session is being continued)/.test(texts(l));
function uses(all, agent) {
  const seen2 = /* @__PURE__ */ new Map();
  for (const { type, timestamp, message } of all) {
    const u = message?.usage;
    if (type !== "assistant" || !u || !message.id || !message.model || message.model === "<synthetic>") continue;
    const written = u.cache_creation ?? {};
    const hour3 = written.ephemeral_1h_input_tokens ?? 0;
    seen2.set(message.id, {
      id: message.id,
      model: message.model,
      agent,
      at: Date.parse(timestamp),
      input: u.input_tokens ?? 0,
      output: u.output_tokens ?? 0,
      reasoning: u.output_tokens_details?.thinking_tokens ?? 0,
      cache_read: u.cache_read_input_tokens ?? 0,
      cache_write_1h: hour3,
      cache_write_5m: written.ephemeral_5m_input_tokens ?? (u.cache_creation_input_tokens ?? 0) - hour3
    });
  }
  return [...seen2.values()];
}
var claudeCode = {
  name: "claude-code",
  session: (env) => env.CLAUDE_CODE_SESSION_ID,
  read(transcript, at3) {
    if (!existsSync5(transcript)) return;
    const main = lines(transcript);
    const turns = main.filter(asked).map((l) => Date.parse(l.timestamp)).sort((a, b) => a - b);
    const from = turns.filter((t) => t <= at3).at(-1);
    if (from === void 0) return;
    const next = turns.find((t) => t > at3);
    const inside = (time) => time >= from && (next === void 0 || time < next);
    const spent = uses(main, "principal").filter((u) => inside(u.at));
    const folder2 = join6(transcript.replace(/\.jsonl$/, ""), "subagents");
    for (const file3 of existsSync5(folder2) ? readdirSync4(folder2).filter((f) => /^agent-.*\.jsonl$/.test(f)) : []) {
      const own = lines(join6(folder2, file3));
      if (!own[0]?.timestamp || !inside(Date.parse(own[0].timestamp))) continue;
      const meta = join6(folder2, file3.replace(/\.jsonl$/, ".meta.json"));
      const name2 = existsSync5(meta) ? String(JSON.parse(readFileSync6(meta, "utf8")).agentType) : "agente";
      spent.push(...uses(own, name2.split(":").at(-1)));
    }
    const answers = main.filter((l) => l.type === "assistant" && inside(Date.parse(l.timestamp)) && texts(l));
    return { environment: "claude-code", from, to: Math.max(from, ...spent.map((u) => u.at)), open: next === void 0, uses: spent, last_text: answers.length ? texts(answers.at(-1)) : "" };
  }
};

// src/usage-log.ts
import { appendFileSync, existsSync as existsSync6, mkdirSync as mkdirSync4, readdirSync as readdirSync5, readFileSync as readFileSync7, rmSync as rmSync3, statSync as statSync3 } from "node:fs";
import { join as join7 } from "node:path";
var root = join7(home, "usage");
var lifetime2 = 30 * 864e5;
var fileOf = (name2) => join7(root, `${name2.replace(/[^\w.-]/g, "")}.jsonl`);
function append(name2, entry) {
  try {
    mkdirSync4(root, { recursive: true, mode: 448 });
    for (const old of readdirSync5(root).map((f) => join7(root, f))) if (Date.now() - statSync3(old).mtimeMs > lifetime2) rmSync3(old, { force: true });
    appendFileSync(fileOf(name2), `${JSON.stringify(entry)}
`, { mode: 384 });
  } catch {
  }
}
function entries(name2) {
  return existsSync6(fileOf(name2)) ? readFileSync7(fileOf(name2), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
}

// src/cost/codex.ts
var log = (session2) => `${session2}.requests`;
function requestHook({ session_id, turn_id, model, agent_id, agent_type, token_usage: t }) {
  if (!session_id || !model || !t) return "";
  const at3 = Date.now();
  const cached2 = t.cached_input_tokens ?? 0;
  const written = t.cache_write_input_tokens ?? 0;
  append(log(session_id), {
    id: `${turn_id}-${at3}`,
    turn: turn_id,
    at: at3,
    model,
    agent: agent_id ? (agent_type ?? "agente").replace(/^ops-/, "") : "principal",
    input: (t.input_tokens ?? 0) - cached2 - written,
    output: t.output_tokens ?? 0,
    reasoning: t.reasoning_output_tokens ?? 0,
    cache_read: cached2,
    cache_write_5m: written,
    cache_write_1h: 0
  });
  return "";
}
var codex = {
  name: "codex",
  session: (env) => env.CODEX_SESSION_ID ?? env.CODEX_THREAD_ID,
  read(session2, at3) {
    const all = entries(log(session2));
    const main = all.filter((u) => u.agent === "principal");
    const starts = [...new Map(main.toReversed().map((u) => [u.turn, u.at])).values()].sort((a, b) => a - b);
    const from = starts.filter((t) => t <= at3).at(-1);
    if (from === void 0) return;
    const next = starts.find((t) => t > at3);
    const uses2 = all.filter((u) => u.at >= from && (next === void 0 || u.at < next));
    return { environment: "codex", from, to: Math.max(...uses2.map((u) => u.at)), open: next === void 0, uses: uses2 };
  }
};

// src/evidence-store.ts
import { existsSync as existsSync7, readdirSync as readdirSync6, readFileSync as readFileSync8 } from "node:fs";
import { join as join8 } from "node:path";
var root2 = join8(home, "evidence");
var sectionsOf = (dir) => readdirSync6(dir).filter((f) => f.endsWith(".txt")).map((f) => f.replace(/\.txt$/, "")).filter((f) => f !== "resumen").join(", ");
function evidenceDir(id) {
  const dir = join8(root2, slug(id, "el id de la evidencia"));
  if (!existsSync7(dir)) throw new UserError(`No existe la evidencia '${id}'. Se guarda 7 d\xEDas`);
  return dir;
}
var evidences = () => (existsSync7(root2) ? readdirSync6(root2) : []).filter((id) => existsSync7(join8(root2, id, "meta.json"))).map((id) => ({ id, meta: JSON.parse(readFileSync8(join8(root2, id, "meta.json"), "utf8")) }));

// src/usage.ts
var networkSource = "red";
var unknown = "sin-sesion";
var session = (env = process.env) => env.OPS_COPILOT_SESSION ?? codex.session(env) ?? claudeCode.session(env) ?? unknown;
var note = (call) => append(session(), call);
function calls(id, from, to) {
  return entries(id).filter((c) => c.at >= from && c.at <= to);
}
async function metered(source2, operation, run, detail = () => ({})) {
  const at3 = Date.now();
  try {
    const result = await run();
    note({ at: at3, source: source2, operation, ms: Date.now() - at3, ...detail(result) });
    return result;
  } catch (error) {
    note({ at: at3, source: source2, operation, ms: Date.now() - at3, failed: true });
    throw error;
  }
}
function investigation(id = session()) {
  const [last] = id === unknown ? [] : evidences().filter(({ meta }) => meta.session === id && meta.end).sort((a, b) => b.meta.end - a.meta.end);
  return last && { reviewed: last.meta.gb, spent: calls(id, last.meta.end, Infinity).reduce((n3, c) => n3 + (c.bytes ?? 0), 0) / 1e9 };
}
function cappedTelemetry(inner, limit) {
  const check3 = () => {
    if ((investigation()?.spent ?? 0) >= limit) throw new UserError(`Se alcanz\xF3 el tope de ${limit} GB de esta investigaci\xF3n. Entrega lo que hay y di qu\xE9 qued\xF3 sin medir. Una persona puede subirlo en budgets.investigation_limit_gb`);
  };
  return {
    ...inner,
    run: async (...args) => (check3(), inner.run(...args)),
    raw: async (...args) => (check3(), inner.raw(...args))
  };
}
var meteredTelemetry = (inner) => ({
  ...inner,
  run: (operation, query) => metered("telemetr\xEDa", operation, () => inner.run(operation, query), (r) => ({ cached: r.cached, bytes: r.scanned_gb * 1e9 })),
  raw: (...args) => metered("telemetr\xEDa", "raw", () => inner.raw(...args), (r) => ({ bytes: r.scanned_gb * 1e9 }))
});
var meteredCode = (inner) => Object.fromEntries(Object.entries(inner).map(([name2, call]) => [name2, (...args) => metered("c\xF3digo", name2, () => call(...args))]));
var meteredNetwork = (inner) => ({
  ...inner,
  run: (operation, query) => metered(networkSource, operation, () => inner.run(operation, query), (r) => ({ cached: r.cached })),
  explore: (exploration, window2, kind) => metered(networkSource, "exploraci\xF3n", () => inner.explore(exploration, window2, kind))
});

// src/network/budget.ts
var root3 = join9(home, "usage");
var hour = 36e5;
function diagnosis() {
  const dir = join9(home, "evidence");
  const own = (existsSync8(dir) ? readdirSync7(dir) : []).map((id) => join9(dir, id, "meta.json")).filter((f) => existsSync8(f)).map((f) => JSON.parse(readFileSync9(f, "utf8"))).filter((m) => m.session === session() && m.at);
  const last = own.sort((a, b) => b.at - a.at)[0];
  return last ? { at: last.at, attack: Boolean(last.attack) } : { at: Date.now() - hour, attack: false };
}
function budget(config, extra, fresh) {
  const { at: at3, attack } = fresh ? { at: Date.now(), attack: true } : diagnosis();
  const file3 = join9(root3, `red-${session().replace(/[^\w-]/g, "")}.txt`);
  const spent = existsSync8(file3) ? readFileSync9(file3, "utf8").split("\n").filter(Boolean).map((l) => l.split(" ")).filter(([time]) => Number(time) >= at3) : [];
  const used = { consulta: spent.filter(([, kind]) => kind === "consulta").length, exploraci\u00F3n: spent.filter(([, kind]) => kind === "exploraci\xF3n").length };
  const base2 = { consulta: (attack ? config.max_queries_attack : void 0) ?? (attack ? 60 : config.max_queries ?? 30), exploraci\u00F3n: config.max_explorations ?? 3 };
  return (kind) => {
    const max = base2[kind] * (extra ? 2 : 1);
    if (used[kind] >= max) throw new NetworkError("presupuesto", `se alcanz\xF3 el presupuesto de ${max} (${kind}) de este diagn\xF3stico. Entrega lo que hay, di qu\xE9 falt\xF3 y pide autorizaci\xF3n a la persona para seguir con --extra`);
    used[kind]++;
    mkdirSync5(root3, { recursive: true, mode: 448 });
    appendFileSync2(file3, `${Date.now()} ${kind}
`, { mode: 384 });
  };
}

// src/network/recorded.ts
import { createHash as createHash4 } from "node:crypto";
import { existsSync as existsSync9, mkdirSync as mkdirSync6, readdirSync as readdirSync8, readFileSync as readFileSync10, writeFileSync as writeFileSync5 } from "node:fs";
import { join as join10 } from "node:path";
var prefix = "network-";
var keyOf = ({ from, to, base: base2, services, ...rest }) => JSON.stringify(Object.entries(rest).filter(([, v]) => v).sort());
function recordNetwork(inner, dir) {
  return {
    ...inner,
    async run(operation, query) {
      const result = await inner.run(operation, query);
      const recording = { operation: prefix + operation, key: keyOf(query), window: { from: query.from, to: query.to }, result };
      mkdirSync6(dir, { recursive: true });
      writeFileSync5(join10(dir, `${prefix}${operation}-${createHash4("sha256").update(JSON.stringify([recording.key, recording.window])).digest("hex").slice(0, 10)}.json`), JSON.stringify(recording, null, 1), { mode: 384 });
      return result;
    }
  };
}
function recordedNetwork(dir) {
  const all = (existsSync9(dir) ? readdirSync8(dir) : []).filter((f) => f.startsWith(prefix)).map((f) => JSON.parse(readFileSync10(join10(dir, f), "utf8"))).filter((r) => r.operation.slice(prefix.length) in networkOperations);
  if (!all.length) return;
  const never = () => Promise.reject(new UserError("Un caso grabado no consulta la red"));
  return {
    name: "caso grabado",
    async run(operation, query) {
      const shared = (r) => Math.min(Date.parse(r.window.to), Date.parse(query.to)) - Math.max(Date.parse(r.window.from), Date.parse(query.from));
      const best = all.filter((r) => r.operation === prefix + operation && (r.any || r.key === keyOf(query))).sort((a, b) => shared(b) - shared(a))[0];
      if (!best || shared(best) < (Date.parse(query.to) - Date.parse(query.from)) / 2) return { rows: [], gaps: [{ what: operation, why: "sin dato", detail: "el caso no lo tiene grabado" }], sampled: 0, cached: true };
      return { ...best.result, cached: true };
    },
    capabilities: async () => ({ rows: [], gaps: [] }),
    verify: async () => [],
    explore: never,
    schema: never
  };
}

// src/secrets.ts
import { execFileSync } from "node:child_process";
var service = "ops-copilot.cloudflare";
var variable = "CLOUDFLARE_API_TOKEN";
var execute = (command2, args, input) => execFileSync(command2, args, { input: input ?? "", encoding: "utf8", stdio: ["pipe", "pipe", "ignore"], timeout: 6e4 });
var safe = (value, what) => {
  if (!/^[\w.-]+$/.test(value)) throw new UserError(`${what} tiene caracteres que no se esperaban`);
  return value;
};
var attempt = (action2) => {
  try {
    return action2();
  } catch {
    return void 0;
  }
};
var keychain = (run) => ({
  name: "Llavero de macOS",
  get: (account) => attempt(() => run("security", ["find-generic-password", "-a", safe(account, "La organizaci\xF3n"), "-s", service, "-w"]).trim()) || void 0,
  set: (account, secret) => void run("security", ["-i"], `add-generic-password -U -a ${safe(account, "La organizaci\xF3n")} -s ${service} -w ${safe(secret, "El token")}
`),
  remove: (account) => attempt(() => run("security", ["delete-generic-password", "-a", safe(account, "La organizaci\xF3n"), "-s", service])) !== void 0
});
var load2 = "$ErrorActionPreference='Stop';[void][Windows.Security.Credentials.PasswordVault,Windows.Security.Credentials,ContentType=WindowsRuntime];$v=New-Object Windows.Security.Credentials.PasswordVault;";
var credentials = (run) => {
  const shell = (script, input) => run("powershell", ["-NoProfile", "-NonInteractive", "-Command", load2 + script], input);
  const at3 = (account) => `'${service}','${safe(account, "La organizaci\xF3n")}'`;
  return {
    name: "Administrador de credenciales de Windows",
    get: (account) => attempt(() => shell(`$c=$v.Retrieve(${at3(account)});$c.RetrievePassword();[Console]::Out.Write($c.Password)`).trim()) || void 0,
    set: (account, secret) => void shell(`$s=[Console]::In.ReadLine();$v.Add((New-Object Windows.Security.Credentials.PasswordCredential(${at3(account)},$s)))`, `${safe(secret, "El token")}
`),
    remove: (account) => attempt(() => shell(`$v.Remove($v.Retrieve(${at3(account)}))`)) !== void 0
  };
};
function vault(platform = process.platform, run = execute) {
  if (run === execute && process.env.OPS_COPILOT_KEYCHAIN === "off") return void 0;
  if (platform === "darwin") return keychain(run);
  if (platform === "win32") return credentials(run);
  return void 0;
}
function readToken(account, env, store) {
  const fixed = env[variable]?.trim();
  if (fixed) return { token: fixed, from: `la variable ${variable}` };
  const kept = store();
  const token = kept?.get(account);
  return token ? { token, from: kept.name } : void 0;
}
var currentToken = (account) => readToken(account, process.env, vault);
function saveToken(account, secret, store) {
  if (!store) throw new UserError(`Este sistema no tiene un llavero compatible. Usa la variable de entorno ${variable}: no se guarda en texto plano`);
  try {
    store.set(account, secret);
  } catch (error) {
    if (error instanceof UserError) throw error;
    throw new UserError(`No se pudo escribir en ${store.name}. Usa la variable de entorno ${variable}: no se guarda en texto plano`);
  }
  if (store.get(account) !== secret) throw new UserError(`${store.name} no devolvi\xF3 el token guardado. Usa la variable de entorno ${variable}`);
  return store.name;
}

// src/telemetry/recorded.ts
import { createHash as createHash5 } from "node:crypto";
import { existsSync as existsSync10, mkdirSync as mkdirSync7, readdirSync as readdirSync9, readFileSync as readFileSync11, writeFileSync as writeFileSync6 } from "node:fs";
import { join as join11 } from "node:path";
var params = ["route", "client", "text", "trace", "endpoint", "owner", "filter", "success"];
var span = (w) => Date.parse(w.to) - Date.parse(w.from);
var overlap = (a, b) => Math.min(Date.parse(a.to), Date.parse(b.to)) - Math.max(Date.parse(a.from), Date.parse(b.from));
var daysBack = (q) => Math.round((Date.parse(q.from) - Date.parse(q.base.from)) / 864e5);
var keyOf2 = (operation, q) => JSON.parse(JSON.stringify({ ...Object.fromEntries(params.map((p) => [p, q[p]])), days: "compares" in operations[operation] ? daysBack(q) : void 0 }));
var window = ({ from, to }) => ({ from, to });
function recorder(inner, dir) {
  const save2 = (recording) => {
    mkdirSync7(dir, { recursive: true });
    const id = createHash5("sha256").update(JSON.stringify([recording.operation, recording.key, recording.window, recording.workloads])).digest("hex").slice(0, 10);
    writeFileSync6(join11(dir, `${recording.operation}-${id}.json`), JSON.stringify(recording, null, 1), { mode: 384 });
    return recording.result;
  };
  return {
    ...inner,
    async run(operation, query) {
      const result = await inner.run(operation, query);
      return save2({ operation, key: keyOf2(operation, query), window: window(query), workloads: query.workloads, result: { ...result, rows: maskRows(result.rows, operations[operation].columns) } });
    },
    async raw(text3, period, gb, rows) {
      const result = await inner.raw(text3, period, gb, rows);
      return save2({ operation: "raw", key: { text: text3 }, window: window(period), result: { ...result, rows: maskRows(result.rows) } });
    }
  };
}
function recorded(dir) {
  if (!existsSync10(dir)) throw new UserError(`No hay grabaciones en ${dir}`);
  const all = readdirSync9(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync11(join11(dir, f), "utf8")));
  const find = (operation, key, wanted, workloads = []) => {
    const [best] = all.filter((r) => r.operation === operation && JSON.stringify(r.key) === JSON.stringify(key) && (!r.workloads?.length || workloads.every((w) => r.workloads.includes(w)))).map((r) => ({ ...r, shared: overlap(r.window, wanted) })).filter((r) => r.shared >= span(wanted) / 2).sort((a, b) => b.shared - a.shared || span(a.window) - span(b.window));
    if (!best) throw new UserError(`Este caso no tiene grabado '${operation}' con esos datos. Decl\xE1ralo como no medido`);
    const only = workloads.length ? best.result.rows.filter((r) => r.service === void 0 || workloads.some((w) => String(r.service).startsWith(w))) : best.result.rows;
    return { ...best.result, rows: only, scanned_gb: 0, window: best.window };
  };
  return {
    language: "sin consulta libre: solo responde lo grabado",
    supports: (operation) => all.some((r) => r.operation === operation),
    run: async (operation, query) => find(operation, keyOf2(operation, query), query, query.workloads),
    raw: async (text3, period) => find("raw", { text: text3 }, period),
    workloads: async () => [...new Set(all.flatMap((r) => r.workloads ?? []))]
  };
}

// src/modules.ts
var telemetryModules = { dynatrace };
var codeModules = { "azure-devops": azureDevops };
var absent = {
  language: "ninguno",
  supports: () => false,
  run: () => Promise.reject(new UserError("telemetr\xEDa: no disponible en esta organizaci\xF3n")),
  raw: () => Promise.reject(new UserError("No hay telemetr\xEDa en este equipo: solo se puede consultar la red")),
  workloads: () => Promise.reject(new UserError("No hay telemetr\xEDa en este equipo"))
};
var edgeOnly = (org2) => !org2.modules.telemetry || readConfig().ready?.length === 1 && readConfig().ready[0] === "network";
var access = { dynatrace: dynatraceAccess, "azure-devops": azureDevopsAccess };
var languages = { "java-spring": javaSpring };
var caseDir = (name2) => join12(orgDir(), "cases", slug(name2, "el caso"), "operations");
function telemetry(org2, limit) {
  const { OPS_COPILOT_CASE: replay, OPS_COPILOT_RECORD: record2 } = process.env;
  if (replay) return recorded(caseDir(replay));
  if (edgeOnly(org2)) return absent;
  const { name: name2, config } = org2.modules.telemetry;
  const module = telemetryModules[name2](config, org2.security ?? {});
  const live = limit ? cappedTelemetry(module, limit) : module;
  return meteredTelemetry(record2 ? recorder(live, caseDir(record2)) : cached(live, join12(home, "cache", org2.org)));
}
function network(org2, { extra = false, fresh = false } = {}) {
  const { OPS_COPILOT_CASE: replay } = process.env;
  if (replay) return recordedNetwork(caseDir(replay));
  const module = org2.modules.network;
  if (!module || !readConfig().network?.[org2.org]?.enabled) return;
  const token = () => currentToken(org2.org)?.token ?? (() => {
    throw new UserError(`No hay un token de red guardado. Ejecuta network login en tu terminal, o define ${variable}`);
  })();
  return meteredNetwork(cloudflare(module.config, { token, dir: join12(home, "cache", `${org2.org}-red`), spend: budget(module.config, extra, fresh) }));
}
function code(org2) {
  if (!org2.modules.code) throw new UserError("La organizaci\xF3n no tiene m\xF3dulo de c\xF3digo. Declara que no se pudo revisar el c\xF3digo");
  return meteredCode(codeModules[org2.modules.code.name](org2.modules.code.config));
}
var language = (stack) => languages[stack ?? ""] ?? generic;

// src/validate.ts
var import_ajv = __toESM(require_ajv(), 1);
import { existsSync as existsSync11, readdirSync as readdirSync10, readFileSync as readFileSync12 } from "node:fs";
import { basename as basename2, resolve as resolve2 } from "node:path";
var import_yaml2 = __toESM(require_dist(), 1);

// src/schemas/network-query.json
var network_query_default = {
  $id: "network-query",
  title: "Consulta de red aprendida",
  type: "object",
  additionalProperties: false,
  required: ["schema_version", "id", "purpose", "dataset", "select", "interpretation", "limits", "approved_by", "approved_at", "cases"],
  properties: {
    schema_version: { const: 1 },
    id: { type: "string", pattern: "^[a-z0-9][a-z0-9-]*$" },
    purpose: { type: "string", minLength: 1 },
    dataset: { type: "string", pattern: "^\\w+$" },
    select: { type: "object", minProperties: 1, propertyNames: { pattern: "^[a-z]\\w*$" }, additionalProperties: { type: "string", pattern: "^\\w+(\\.\\w+)?$" } },
    filters: { type: "array", items: { type: "string", pattern: "^\\w+$" } },
    interpretation: { type: "string", minLength: 1 },
    limits: { type: "string" },
    approved_by: { type: "string" },
    approved_at: { type: "string" },
    cases: { type: "array", items: { type: "string" } },
    review: { type: "string" }
  }
};

// src/schemas/org.json
var org_default = {
  $id: "org",
  title: "Manifiesto de organizaci\xF3n",
  type: "object",
  additionalProperties: false,
  required: ["schema_version", "org", "timezone", "language", "modules", "budgets"],
  properties: {
    schema_version: { const: 1, default: 1, description: "Versi\xF3n del formato. No la cambies." },
    org: { type: "string", pattern: "^[a-z0-9][a-z0-9-]*$", description: "Identificador en min\xFAsculas y con guiones." },
    description: { type: "string", description: "Qu\xE9 hace la organizaci\xF3n, en una l\xEDnea." },
    timezone: { type: "string", format: "timezone", description: "Zona horaria IANA para mostrar las horas. Ejemplo: America/Bogota." },
    language: { type: "string", pattern: "^[a-z]{2}$", default: "es", description: "Idioma de los reportes, con dos letras." },
    modules: {
      type: "object",
      additionalProperties: false,
      description: "Herramientas que usa la organizaci\xF3n. Al menos telemetr\xEDa o red.",
      properties: {
        telemetry: {
          type: "object",
          additionalProperties: false,
          required: ["name", "config"],
          "x-required-for": ["bugs"],
          description: "De d\xF3nde salen logs, trazas y m\xE9tricas.",
          properties: {
            name: { enum: ["dynatrace"], description: "M\xF3dulo de telemetr\xEDa." },
            config: { type: "object", "x-module": "telemetry", description: "Datos propios del m\xF3dulo." }
          }
        },
        code: {
          type: "object",
          additionalProperties: false,
          required: ["name", "config"],
          "x-required-for": ["bugs"],
          description: "D\xF3nde est\xE1 el c\xF3digo.",
          properties: {
            name: { enum: ["azure-devops"], description: "M\xF3dulo de repositorios." },
            config: { type: "object", "x-module": "code", description: "Datos propios del m\xF3dulo." }
          }
        },
        network: {
          type: "object",
          additionalProperties: false,
          required: ["name", "config"],
          description: "Opcional. Qu\xE9 se bloque\xF3 en el borde y qu\xE9 lleg\xF3 al origen. Cada persona lo activa en su equipo.",
          properties: {
            name: { enum: ["cloudflare"], description: "M\xF3dulo de red." },
            config: { type: "object", "x-module": "network", description: "Datos propios del m\xF3dulo." }
          }
        }
      }
    },
    runtime: {
      type: "object",
      additionalProperties: false,
      "x-recommended": true,
      description: "D\xF3nde corren los servicios.",
      properties: {
        cluster: { type: "string", description: "Nombre del cluster de Kubernetes." },
        namespace: { type: "string", description: "Namespace de los servicios." },
        cloud_project: { type: "string", description: "Proyecto o cuenta de la nube." }
      }
    },
    naming: {
      type: "object",
      additionalProperties: false,
      "x-recommended": true,
      description: "C\xF3mo se nombran los servicios y las versiones.",
      properties: {
        workload_suffix: { type: "string", description: "Lo que se agrega al servicio para formar el workload. Ejemplo: -deployment." },
        image_version_example: { type: "string", description: "Una versi\xF3n de imagen real." },
        image_version_mapping: { type: "string", description: "C\xF3mo llegar de esa versi\xF3n al build y al commit." }
      }
    },
    layers: { type: "array", items: { type: "string" }, description: "Capas de la arquitectura." },
    entry_layers: { type: "array", items: { type: "string" }, "x-required-for": ["attacks"], description: "Capas que reciben tr\xE1fico de clientes. Ah\xED se buscan los ataques." },
    default_stack: { type: "string", "x-recommended": true, description: "Lenguaje de los servicios que no declaran otro. Ejemplo: java-spring, node, python." },
    logs: {
      type: "object",
      additionalProperties: false,
      "x-recommended": true,
      description: "C\xF3mo leer los logs.",
      properties: {
        line_example: { type: "string", description: "Una l\xEDnea real, sin datos de clientes." },
        notes: { type: "array", items: { type: "string" }, description: "Particularidades que hay que conocer." }
      }
    },
    security: {
      type: "object",
      additionalProperties: false,
      description: "Contexto para buscar ataques.",
      "x-required-for": ["attacks"],
      properties: {
        auth_workload: { type: "string", "x-recommended": true, description: "Workload que registra los inicios de sesi\xF3n." },
        auth_system: { enum: ["keycloak"], "x-recommended": true, description: "Sistema que maneja los inicios de sesi\xF3n." },
        trusted_images: { type: "array", items: { type: "string" }, "x-required-for": ["attacks"], description: "Prefijos de los registros de im\xE1genes conocidos." },
        system_namespaces: { type: "array", items: { type: "string" }, description: "Namespaces de plataforma, donde es normal el acceso al nodo." },
        known_normal: { type: "array", items: { type: "string" }, description: "Comportamientos que parecen un ataque y no lo son." }
      }
    },
    data_policy: { $ref: "#/$defs/data_policy" },
    budgets: { $ref: "#/$defs/budgets", required: ["default_window", "max_window", "scan_limit_gb"] }
  },
  $defs: {
    data_policy: {
      type: "object",
      additionalProperties: false,
      "x-recommended": true,
      description: "Qu\xE9 se puede mostrar y a qu\xE9 modelos se puede enviar.",
      properties: {
        allowed_models: { type: "array", items: { type: "string" }, description: "Modelos aprobados para recibir datos de producci\xF3n." },
        mask: { type: "array", items: { type: "string" }, description: "Datos que siempre se enmascaran. Ejemplo: documento, telefono, email, tarjeta." }
      }
    },
    budgets: {
      type: "object",
      additionalProperties: false,
      description: "Topes de cada diagn\xF3stico.",
      properties: {
        default_window: { type: "string", pattern: "^[0-9]+[mh]$", default: "1h", description: "Ventana si no se indica otra." },
        max_window: { type: "string", pattern: "^[0-9]+[mh]$", default: "12h", description: "Ventana m\xE1xima." },
        scan_limit_gb: { type: "integer", minimum: 1, default: 50, description: "GB m\xE1ximos por consulta." },
        investigation_limit_gb: { type: "integer", minimum: 1, default: 600, description: "GB m\xE1ximos de las consultas que siguen a una evidencia, entre todos los agentes." }
      }
    }
  }
};

// src/schemas/team.json
var team_default = {
  $id: "team",
  title: "Manifiesto de equipo",
  type: "object",
  additionalProperties: false,
  required: ["schema_version", "team", "description", "services", "flows"],
  properties: {
    schema_version: { const: 1, default: 1, description: "Versi\xF3n del formato. No la cambies." },
    team: { type: "string", pattern: "^[a-z0-9][a-z0-9-]*$", description: "Identificador en min\xFAsculas y con guiones. Igual al nombre del archivo." },
    description: { type: "string", description: "Qu\xE9 hace el equipo, en una l\xEDnea." },
    approvers: { type: "array", items: { type: "string" }, "x-recommended": true, description: "Qui\xE9n aprueba los diagn\xF3sticos y los post-mortem." },
    owner_tag: { type: "string", description: "Valor con el que la telemetr\xEDa marca los servicios del equipo." },
    code_project: { type: "string", pattern: "^[^\"'`$&|<>^%\\\\]+$", "x-required-for": ["bugs"], description: "Proyecto u organizaci\xF3n donde est\xE1n los repos." },
    default_stack: { type: "string", description: "Lenguaje de los servicios del equipo, si difiere del de la organizaci\xF3n." },
    contacts: {
      type: "object",
      additionalProperties: false,
      description: "C\xF3mo escalar al equipo.",
      properties: {
        board: { type: "string", description: "Tablero o equipo para los tickets." },
        channel: { type: "string", description: "Canal de mensajes." }
      }
    },
    services: {
      type: "array",
      minItems: 1,
      description: "Servicios del equipo. Cada servicio lo declara solo su due\xF1o.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name"],
        properties: {
          name: { type: "string", description: "Nombre del servicio." },
          layer: { type: "string", "x-recommended": true, description: "Capa, de las declaradas en la organizaci\xF3n." },
          stack: { type: "string", description: "Lenguaje, si difiere del valor por defecto." },
          repo: { type: "string", description: "Repo, si difiere del nombre." },
          code_project: { type: "string", pattern: "^[^\"'`$&|<>^%\\\\]+$", description: "Proyecto, si difiere del equipo." },
          workload: { type: "string", description: "Workload, si no sigue la convenci\xF3n." },
          telemetry_service: { type: "string", description: "Nombre en la telemetr\xEDa, si no sigue la convenci\xF3n." },
          notes: { type: "string", description: "Qu\xE9 hace y de qu\xE9 depende." }
        }
      }
    },
    flows: {
      type: "object",
      minProperties: 1,
      propertyNames: { pattern: "^[a-z0-9][a-z0-9-]*$" },
      "x-key": "nombre-del-flujo",
      description: "Lo que hace el usuario final y los servicios que participan.",
      additionalProperties: {
        type: "object",
        additionalProperties: false,
        required: ["description", "hops"],
        properties: {
          description: { type: "string", description: "Qu\xE9 hace el usuario." },
          entrypoints: { type: "array", items: { type: "string" }, "x-recommended": true, description: "Entradas del flujo. Ejemplo: POST /pagos/v1/iniciar." },
          hops: { type: "array", minItems: 1, items: { type: "string" }, description: "Servicios en orden de llamada." },
          side_deps: { type: "array", items: { type: "string" }, description: "Dependencias fuera del camino principal." },
          success_signal: { type: "string", "x-recommended": true, description: "Log o respuesta que confirma que termin\xF3 bien." },
          notes: { type: "string", description: "Pasos as\xEDncronos o reglas de negocio." }
        }
      }
    },
    external_deps: { type: "object", "x-key": "servicio-de-otro-equipo", additionalProperties: { type: "string", description: "Equipo due\xF1o." }, description: "Servicios de otros equipos y su due\xF1o." },
    known_issues: {
      type: "array",
      description: "Problemas ya diagnosticados.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "signature", "cause", "action"],
        properties: {
          id: { type: "string", description: "Identificador corto." },
          flows: { type: "array", items: { type: "string" }, description: "Flujos donde aparece." },
          signature: { type: "string", description: "Filtro probado que lo identifica en los logs." },
          cause: { type: "string", description: "Causa ra\xEDz." },
          action: { type: "string", description: "Qu\xE9 hacer o a qui\xE9n escalar." }
        }
      }
    },
    data_policy: { $ref: "org#/$defs/data_policy", "x-recommended": false, description: "Solo para endurecer lo que define la organizaci\xF3n." },
    budgets: { $ref: "org#/$defs/budgets", description: "Solo para reducir los topes de la organizaci\xF3n." }
  }
};

// src/schemas/dynatrace.json
var dynatrace_default = {
  $id: "dynatrace",
  type: "object",
  additionalProperties: false,
  required: ["environment", "context", "error_filter"],
  properties: {
    environment: { type: "string", pattern: "^https://[A-Za-z0-9.-]+/?$", description: "URL del ambiente de Dynatrace." },
    context: { type: "string", pattern: "^[A-Za-z0-9_-]+$", description: "Nombre del contexto de dtctl." },
    service_pattern: { type: "string", "x-recommended": true, description: "Nombre del servicio en Dynatrace. Usa {service}. Ejemplo: {service}-deployment-*." },
    owner_tag_prefix: { type: "string", "x-recommended": true, description: "Prefijo del tag que indica el equipo due\xF1o." },
    error_filter: { type: "string", description: "Filtro DQL que encuentra errores en los logs." },
    warn_filter: { type: "string", description: "Filtro DQL que encuentra advertencias." },
    log_pattern: { type: "string", "x-recommended": true, description: "Patr\xF3n DPL que saca logger y msg de cada l\xEDnea de log. Sin \xE9l, los errores se agrupan por la l\xEDnea completa." },
    person_pattern: { type: "string", "x-recommended": true, description: "Patr\xF3n DPL que saca person, el identificador del cliente, de cada l\xEDnea de log. Sin \xE9l no hay reporte de afectados." },
    client_ip_field: { type: "string", "x-required-for": ["attacks"], description: "Campo del span con la IP del cliente." },
    user_agent_field: { type: "string", "x-required-for": ["attacks"], default: "http.request.header.user-agent", description: "Campo del span con el User-Agent." }
  }
};

// src/schemas/azure-devops.json
var azure_devops_default = {
  $id: "azure-devops",
  type: "object",
  additionalProperties: false,
  required: ["organization", "tenant"],
  properties: {
    organization: { type: "string", pattern: "^[A-Za-z0-9-]+$", description: "Organizaci\xF3n de Azure DevOps." },
    tenant: { type: "string", pattern: "^[0-9a-f-]{36}$", description: "Id del tenant de Microsoft Entra." },
    build_id_pattern: { type: "string", "x-recommended": true, description: "Expresi\xF3n regular que saca el id del build de la versi\xF3n de imagen. Ejemplo: build-([0-9]+)." }
  }
};

// src/schemas/cloudflare.json
var cloudflare_default2 = {
  $id: "cloudflare",
  title: "M\xF3dulo Cloudflare",
  type: "object",
  additionalProperties: false,
  required: ["zones"],
  properties: {
    zones: {
      type: "array",
      minItems: 1,
      description: "Zonas que se consultan. Sin tokens: cada persona guarda el suyo en el llavero de su equipo.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "id"],
        properties: {
          name: { type: "string", pattern: "^[a-z0-9][a-z0-9-]*$", description: "Nombre corto para los reportes." },
          id: { type: "string", pattern: "^[0-9a-f]{32}$", description: "Id de la zona, en su p\xE1gina de resumen." },
          hosts: { type: "array", items: { type: "string" }, "x-recommended": true, description: "Hosts p\xFAblicos de la zona." },
          services: { type: "array", items: { type: "string" }, "x-recommended": true, description: "Servicios de entrada que reciben ese tr\xE1fico. Permite cruzar con la telemetr\xEDa." }
        }
      }
    },
    max_queries: { type: "integer", minimum: 1, default: 30, description: "Consultas por diagn\xF3stico, sin contar la cach\xE9. Provisional." },
    max_queries_attack: { type: "integer", minimum: 1, default: 60, description: "Consultas si la evidencia ya midi\xF3 un ataque. Provisional." },
    max_explorations: { type: "integer", minimum: 0, default: 3, description: "Consultas nuevas por diagn\xF3stico. Provisional." }
  }
};

// src/schemas/diagnosis.json
var diagnosis_default = {
  $id: "diagnosis",
  title: "Diagn\xF3stico",
  type: "object",
  additionalProperties: false,
  required: ["type", "title", "impact", "conclusion", "cause", "confidence", "facts", "missing", "recommendations", "business"],
  properties: {
    schema_version: { const: 1, default: 1, description: "Versi\xF3n del formato. La pone el c\xF3digo." },
    type: { enum: ["ataque", "bug", "mixto", "no concluyente"], description: "Resultado del triage." },
    title: { type: "string", minLength: 1, description: "El problema en lenguaje simple." },
    impact: { type: "string", minLength: 1, description: "Requests fallidos, porcentaje, rutas y personas, con n\xFAmeros." },
    conclusion: { type: "string", minLength: 1, description: "Qu\xE9 pas\xF3, en una o dos frases." },
    cause: {
      type: "object",
      additionalProperties: false,
      required: ["type", "origin", "summary"],
      description: "Causa ra\xEDz, o la hip\xF3tesis m\xE1s fuerte si la confianza no es alta.",
      properties: {
        type: { enum: ["ataque", "c\xF3digo", "despliegue", "base de datos", "cach\xE9", "cola", "contenedor", "m\xE1quina virtual", "Kubernetes o nodo", "red", "entrada del ambiente", "proveedor externo", "configuraci\xF3n", "sin determinar"], description: "Un solo tipo de falla." },
        origin: { type: "string", minLength: 1, description: "Servicio o destino donde nace." },
        summary: { type: "string", minLength: 1, description: "El mecanismo, en una o dos frases." }
      }
    },
    chain: { type: "string", description: "Origen, servicio afectado y entrada, separados por flechas." },
    confidence: { enum: ["alta", "media", "baja"], description: "Confianza general." },
    confidence_reason: { type: "string", description: "Por qu\xE9 no es alta, en una frase." },
    facts: {
      type: "array",
      minItems: 1,
      description: "Hechos medidos, cada uno con su fuente.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["fact", "source"],
        properties: {
          fact: { type: "string", minLength: 1, description: "Lo que se midi\xF3, con su n\xFAmero." },
          source: { type: "string", minLength: 1, description: "Secci\xF3n de la evidencia u operaci\xF3n que lo muestra." }
        }
      }
    },
    hypotheses: {
      type: "array",
      description: "Lo que queda abierto.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["text", "confidence", "reason"],
        properties: {
          text: { type: "string", minLength: 1, description: "La hip\xF3tesis." },
          confidence: { enum: ["alta", "media", "baja"], description: "Confianza en ella." },
          reason: { type: "string", minLength: 1, description: "Por qu\xE9." }
        }
      }
    },
    discarded: { type: "array", items: { type: "string" }, description: "La otra explicaci\xF3n fuerte y el dato que la descarta." },
    contradictions: { type: "array", items: { type: "string" }, description: "Datos que no encajan y siguen sin resolver." },
    missing: {
      type: "array",
      description: "Lo que no se pudo saber. Vac\xEDa si nada relevante falt\xF3.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["what", "why"],
        properties: {
          what: { type: "string", minLength: 1, description: "Dato u operaci\xF3n que falt\xF3." },
          why: { enum: ["plan", "permiso", "plan o permiso", "muestreo", "retenci\xF3n", "error temporal", "presupuesto", "header ausente", "cambio de esquema", "l\xEDmite de la fuente", "sin m\xF3dulo", "sin dato"], description: "Causa comprobada. Si no se distingue, plan o permiso." },
          affects: { type: "string", description: "Conclusi\xF3n que afecta. Vac\xEDo si no cambia ninguna." },
          alternative: { type: "string", description: "Qu\xE9 se us\xF3 en su lugar." },
          fix: { type: "string", description: "C\xF3mo conseguirlo. Primero lo que no cuesta." }
        }
      }
    },
    recommendations: {
      type: "array",
      minItems: 1,
      description: "Qu\xE9 hacer, en orden.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["kind", "action"],
        properties: {
          kind: { enum: ["contener", "mitigar", "corregir", "comprobar", "prevenir", "escalar"], description: "Para qu\xE9 sirve." },
          action: { type: "string", minLength: 1, description: "La acci\xF3n concreta." }
        }
      }
    },
    attack: {
      type: "object",
      additionalProperties: false,
      required: ["pattern", "status", "exposed", "accounts", "vulnerability"],
      description: "Obligatorio si type es ataque o mixto.",
      properties: {
        pattern: { type: "string", minLength: 1, description: "Patr\xF3n del cat\xE1logo, o sin patr\xF3n conocido." },
        status: { type: "string", minLength: 1, description: "Activo o detenido, con la hora." },
        exposed: { type: "string", minLength: 1, description: "Campos y respuestas 200, o no medible." },
        accounts: { type: "string", minLength: 1, description: "Cuentas confirmadas y probables, o sin se\xF1ales." },
        vulnerability: { type: "string", minLength: 1, description: "Control que falta, con archivo y l\xEDnea si se confirm\xF3." }
      }
    },
    not_attack: {
      type: "object",
      additionalProperties: false,
      required: ["reason", "source"],
      description: "Obligatorio si la evidencia midi\xF3 un ataque y type no es ataque ni mixto.",
      properties: {
        reason: { type: "string", minLength: 1, description: "El dato medido que prueba que el tr\xE1fico es leg\xEDtimo." },
        source: { type: "string", minLength: 1, description: "Secci\xF3n de la evidencia que lo muestra, persona o known_normal." }
      }
    },
    known_issue: { type: "string", description: "Id del problema conocido." },
    similar_case: { type: "string", description: "Caso parecido y el dato de hoy que lo confirma o lo descarta." },
    drift: { type: "string", description: "Servicios fuera del flujo o hops sin tr\xE1fico." },
    business: {
      type: "object",
      additionalProperties: false,
      required: ["what", "status", "who", "why", "doing", "customers", "owner"],
      description: "Para personas no t\xE9cnicas, sin siglas ni nombres de servicios.",
      properties: {
        what: { type: "string", minLength: 1, description: "Lo que vio el cliente." },
        status: { enum: ["en curso", "mitigado", "resuelto", "por confirmar"], description: "Estado del incidente." },
        who: { type: "string", minLength: 1, description: "A cu\xE1ntos afect\xF3 y en qu\xE9 parte." },
        why: { type: "string", minLength: 1, description: "La causa en lenguaje simple." },
        doing: { type: "string", minLength: 1, description: "Qu\xE9 se est\xE1 haciendo." },
        customers: { type: "string", minLength: 1, description: "Qu\xE9 deben hacer los clientes." },
        owner: { type: "string", minLength: 1, description: "Equipo responsable." }
      }
    },
    diagram: { type: "string", description: "Nodos y flechas del diagrama, uno por l\xEDnea." }
  }
};

// src/schemas/case.json
var case_default = {
  $id: "case",
  title: "Caso",
  type: "object",
  required: ["id"],
  properties: {
    schema_version: { const: 1, description: "Versi\xF3n del formato." },
    id: { type: "string", pattern: "^[a-z0-9][a-z0-9-]*$", description: "Igual al nombre de la carpeta." },
    status: { enum: ["propuesto", "aprobado", "corregido", "rechazado"], description: "Revisi\xF3n de una persona." },
    type: { enum: ["bug", "incidente", "ataque", "mixto", "sano"], description: "Qu\xE9 fue." },
    closed: { type: "boolean", description: "Tiene post-mortem cargado." },
    origin: { type: "string" },
    root_cause: { type: "string" },
    fingerprint: { type: "array", items: { type: "string" } },
    discarded: { type: "array", items: { type: "string" } },
    checks: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["from", "to"],
        properties: {
          from: { type: "string" },
          to: { type: "string" },
          result: { enum: ["ataque", "mixto", "sin_senales_de_ataque"] },
          service: { type: "string" },
          flow: { type: "string" },
          services: { type: "string" },
          cause: { type: "string" },
          scan: { enum: ["ATAQUE", "SOSPECHOSO", "NO REVISADO", "SIN SE\xD1ALES"] }
        }
      }
    },
    reviews: {
      type: "array",
      items: {
        type: "object",
        required: ["verdict", "by", "at"],
        properties: {
          verdict: { enum: ["aprobado", "corregido", "rechazado"] },
          by: { type: "string" },
          at: { type: "string" },
          note: { type: "string" }
        }
      }
    }
  }
};

// src/schemas/postmortem.json
var postmortem_default = {
  $id: "postmortem",
  title: "Post-mortem",
  type: "object",
  additionalProperties: false,
  required: ["id", "type", "status", "team", "started_at", "resolved_at", "origin_service", "root_cause_type", "root_cause", "diagnosis_was"],
  properties: {
    schema_version: { const: 1, description: "Versi\xF3n del formato." },
    id: { type: "string", description: "Igual al caso." },
    type: { enum: ["bug", "incidente", "ataque"], description: "Qu\xE9 fue." },
    status: { enum: ["mitigado", "resuelto"], description: "Estado final." },
    team: { type: "string", description: "Equipo responsable." },
    flows: { type: "array", items: { type: "string" }, "x-recommended": true, description: "Flujos afectados." },
    started_at: { type: "string", description: "Inicio, con zona horaria." },
    detected_at: { type: "string", "x-recommended": true, description: "Cu\xE1ndo se detect\xF3." },
    resolved_at: { type: "string", description: "Cu\xE1ndo se resolvi\xF3." },
    origin_service: { type: "string", description: "Servicio donde naci\xF3." },
    root_cause_type: { enum: ["codigo", "infra", "configuracion", "dependencia", "ataque"], description: "Tipo de causa." },
    root_cause: { type: "string", description: "Una l\xEDnea con la causa confirmada." },
    attack_pattern: { type: "string", description: "Obligatorio si type es ataque." },
    signature: { type: "string", "x-recommended": true, description: "Texto o c\xF3digo de error que lo identifica." },
    affected_users: { type: ["string", "number"], "x-recommended": true, description: "Personas afectadas." },
    fixed_in: { type: ["string", "number"], "x-recommended": true, description: "Versi\xF3n que lo corrige." },
    diagnosis_id: { type: "string", description: "Diagn\xF3stico relacionado." },
    diagnosis_was: { enum: ["correcto", "parcial", "incorrecto", "sin-diagnostico"], description: "C\xF3mo result\xF3 el diagn\xF3stico." }
  },
  "x-sections": {
    required: ["Causa ra\xEDz", "Soluci\xF3n aplicada"],
    all: ["Qu\xE9 pas\xF3", "L\xEDnea de tiempo", "Causa ra\xEDz", "Qu\xE9 intervino", "C\xF3mo se lleg\xF3 a la soluci\xF3n", "Qu\xE9 se prob\xF3 y no sirvi\xF3", "Soluci\xF3n aplicada", "C\xF3mo prevenirlo", "Acciones pendientes"]
  }
};

// src/schema.ts
var orgSchema = org_default;
var teamSchema = team_default;
var diagnosisSchema = diagnosis_default;
var caseSchema = case_default;
var postmortemSchema = postmortem_default;
var networkQuerySchema = network_query_default;
var moduleSchemas = {
  telemetry: { dynatrace: dynatrace_default },
  code: { "azure-devops": azure_devops_default },
  network: { cloudflare: cloudflare_default2 }
};
function deref(schema) {
  if (!schema.$ref) return schema;
  const { $ref, ...own } = schema;
  return { ...orgSchema.$defs[$ref.split("/").pop()], ...own };
}

// src/validate.ts
var ajv = new import_ajv.Ajv({ allErrors: true, strict: false, allowUnionTypes: true });
ajv.addFormat("timezone", (zone) => {
  try {
    new Intl.DateTimeFormat("es", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
});
for (const schema of [orgSchema, teamSchema, diagnosisSchema, caseSchema, postmortemSchema, networkQuerySchema]) ajv.addSchema(schema);
for (const schema of Object.values(moduleSchemas).flatMap(Object.values)) ajv.addSchema(schema);
var at2 = (path) => path.replace(/^\//, "").replaceAll("/", ".") || "ra\xEDz";
var join13 = (path, key) => `${path}/${key}`;
function explain2(error, prefix2) {
  const path = at2(prefix2 + error.instancePath);
  const { params: params3 } = error;
  switch (error.keyword) {
    case "required":
      return `Falta el campo obligatorio ${at2(join13(prefix2 + error.instancePath, params3.missingProperty))}`;
    case "additionalProperties":
      return `Campo desconocido ${at2(join13(prefix2 + error.instancePath, params3.additionalProperty))}`;
    case "enum":
      return `${path}: usa una de estas opciones: ${params3.allowedValues.join(", ")}`;
    case "const":
      return `${path}: debe ser ${params3.allowedValue}`;
    case "type":
      return `${path}: debe ser de tipo ${params3.type}`;
    case "format":
      return `${path}: no es una zona horaria IANA`;
    case "pattern":
      return `${path}: formato no v\xE1lido, debe cumplir ${params3.pattern}`;
    default:
      return `${path}: ${error.message}`;
  }
}
function check(id, data, prefix2 = "") {
  const validate2 = ajv.getSchema(id);
  return validate2(data) ? [] : validate2.errors.filter((e) => e.keyword !== "propertyNames").map((e) => explain2(e, prefix2));
}
function completeness(raw, data, uses2, path, report) {
  const schema = deref(raw);
  if (Array.isArray(data)) return data.forEach((item, i) => schema.items && completeness(schema.items, item, uses2, join13(path, item?.name ?? item?.id ?? String(i)), report));
  if (!data || typeof data !== "object") return;
  const values = data;
  for (const [key, rawChild] of Object.entries(schema.properties ?? {})) {
    const child = deref(rawChild);
    const where = join13(path, key);
    if (values[key] !== void 0) {
      completeness(child, values[key], uses2, where, report);
      continue;
    }
    if (schema.required?.includes(key)) continue;
    const use = child["x-required-for"]?.find((u) => uses2.includes(u));
    if (use) report.errors.push(`Falta ${at2(where)}: es obligatorio para ${use === "bugs" ? "bugs" : "ataques"}`);
    else if (child["x-recommended"]) report.warnings.push(`Falta ${at2(where)}: ${child.description}`);
  }
  if (schema["x-key"] && typeof schema.additionalProperties === "object") {
    for (const [key, value] of Object.entries(values)) completeness(schema.additionalProperties, value, uses2, join13(path, key), report);
  }
}
function validateOrg(org2, uses2) {
  const report = { errors: check("org", org2), warnings: [] };
  completeness(orgSchema, org2, uses2, "", report);
  for (const [kind, schemas] of Object.entries(moduleSchemas)) {
    const module = org2.modules?.[kind];
    if (!module || !schemas[module.name]) continue;
    const config = module.config ?? {};
    const prefix2 = `/modules/${kind}/config`;
    report.errors.push(...check(module.name, config, prefix2));
    completeness(schemas[module.name], config, uses2, prefix2, report);
  }
  if (org2.modules && !org2.modules.telemetry && !org2.modules.network) report.errors.push("modules: declara telemetry o network");
  else if (org2.modules && !org2.modules.telemetry && uses2.includes("attacks")) report.warnings.push("Sin modules.telemetry: en un ataque no se mide el impacto en los servicios");
  const zones = org2.modules?.network?.config?.zones ?? [];
  for (const { name: name2 } of zones.filter((z, i) => zones.findIndex((o) => o.name === z.name) !== i)) report.errors.push(`modules.network.config.zones: '${name2}' est\xE1 repetida`);
  if (org2.data_policy && !org2.data_policy.allowed_models) report.warnings.push("Falta data_policy.allowed_models: sin esa lista no hay modelos aprobados para datos de producci\xF3n");
  for (const [name2, { economico }] of Object.entries(environments)) {
    if (economico && org2.data_policy?.allowed_models && !org2.data_policy.allowed_models.some((m) => m.toLowerCase().includes(economico))) report.warnings.push(`data_policy.allowed_models: no incluye '${economico}', el modelo econ\xF3mico en ${name2}. Ah\xED quedan bloqueados ${economicAgents.join(", ")}`);
  }
  for (const layer of org2.entry_layers ?? []) {
    if (!org2.layers?.includes(layer)) report.errors.push(`entry_layers: la capa '${layer}' no est\xE1 en layers`);
  }
  return report;
}
var minutes = (window2) => parseInt(window2) * (window2.endsWith("h") ? 60 : 1);
function validateTeam(team2, org2, uses2) {
  const report = { errors: check("team", team2), warnings: [] };
  completeness(teamSchema, team2, uses2, "", report);
  if (report.errors.length) return report;
  const names = team2.services.map((s) => s.name);
  const known2 = /* @__PURE__ */ new Set([...names, ...Object.keys(team2.external_deps ?? {})]);
  for (const name2 of new Set(names.filter((n3, i) => names.indexOf(n3) !== i))) report.errors.push(`services: '${name2}' est\xE1 repetido`);
  for (const service2 of team2.services) {
    if (service2.layer && org2.layers && !org2.layers.includes(service2.layer)) report.errors.push(`services.${service2.name}.layer: '${service2.layer}' no est\xE1 en las capas de la organizaci\xF3n`);
  }
  for (const [name2, flow] of Object.entries(team2.flows)) {
    for (const hop of flow.hops) if (!names.includes(hop)) report.errors.push(`flows.${name2}.hops: '${hop}' no est\xE1 en services`);
    for (const dep of flow.side_deps ?? []) if (!known2.has(dep)) report.warnings.push(`flows.${name2}.side_deps: '${dep}' no est\xE1 en services ni en external_deps`);
  }
  for (const [name2, owner] of Object.entries(team2.external_deps ?? {})) {
    if (owner === team2.team) report.errors.push(`external_deps.${name2}: es de este equipo, decl\xE1ralo en services`);
    else if (names.includes(name2)) report.errors.push(`external_deps.${name2}: tambi\xE9n est\xE1 en services`);
  }
  for (const issue of team2.known_issues ?? []) {
    for (const flow of issue.flows ?? []) if (!team2.flows[flow]) report.errors.push(`known_issues.${issue.id}.flows: no existe el flujo '${flow}'`);
  }
  const allowed = org2.data_policy?.allowed_models;
  for (const model of team2.data_policy?.allowed_models ?? []) {
    if (!allowed?.includes(model)) report.errors.push(`data_policy.allowed_models: la organizaci\xF3n no permite '${model}'`);
  }
  const { default_window, max_window, scan_limit_gb, investigation_limit_gb } = team2.budgets ?? {};
  const max = org2.budgets.max_window;
  if (max_window && minutes(max_window) > minutes(max)) report.errors.push(`budgets.max_window: supera el tope de la organizaci\xF3n (${max})`);
  if (default_window && minutes(default_window) > minutes(max_window ?? max)) report.errors.push(`budgets.default_window: supera la ventana m\xE1xima (${max_window ?? max})`);
  if (scan_limit_gb && scan_limit_gb > org2.budgets.scan_limit_gb) report.errors.push(`budgets.scan_limit_gb: supera el tope de la organizaci\xF3n (${org2.budgets.scan_limit_gb})`);
  const investigation2 = org2.budgets.investigation_limit_gb ?? investigationLimit;
  if (investigation_limit_gb && investigation_limit_gb > investigation2) report.errors.push(`budgets.investigation_limit_gb: supera el tope de la organizaci\xF3n (${investigation2})`);
  return report;
}
function validateStructure(dir) {
  const report = { errors: [], warnings: [] };
  const teams = resolve2(dir, "teams");
  for (const file3 of existsSync11(teams) ? readdirSync10(teams, { recursive: true }).filter((f) => /\.ya?ml$/i.test(f)).sort() : []) {
    if (basename2(file3) !== file3 || !file3.endsWith(".yaml")) {
      report.warnings.push(`teams/${file3.replaceAll("\\", "/")}: se ignora. Los equipos van directo en teams/, con extensi\xF3n .yaml`);
      continue;
    }
    const name2 = basename2(file3, ".yaml");
    const { team: team2 } = load(resolve2(teams, file3)) ?? {};
    if (team2 && team2 !== name2) report.errors.push(`teams/${file3}: el campo team dice '${team2}'. El archivo debe llamarse ${team2}.yaml, o el campo debe decir '${name2}'`);
  }
  const queries2 = resolve2(dir, "network");
  for (const file3 of existsSync11(queries2) ? readdirSync10(queries2).filter((f) => f.endsWith(".yaml")) : []) {
    const query = load(resolve2(queries2, file3));
    report.errors.push(...check("network-query", query).map((e) => `network/${file3}: ${e}`));
    if (query.review) report.warnings.push(`network/${file3}: necesita revisi\xF3n, ${query.review}`);
  }
  const cases2 = resolve2(dir, "cases");
  for (const entry of existsSync11(cases2) ? readdirSync10(cases2, { withFileTypes: true }) : []) {
    if (!entry.isDirectory()) continue;
    if (!existsSync11(resolve2(cases2, entry.name, "case.yaml"))) report.warnings.push(`cases/${entry.name}: se ignora, porque no tiene case.yaml`);
    else if (!/^[a-z0-9][a-z0-9-]*$/.test(entry.name)) report.warnings.push(`cases/${entry.name}: no se puede abrir. Usa min\xFAsculas, n\xFAmeros y guiones`);
  }
  return report;
}
function validateCases(dir) {
  const report = { errors: [], warnings: [] };
  const root5 = resolve2(dir, "cases");
  for (const name2 of existsSync11(root5) ? readdirSync10(root5).filter((f) => existsSync11(resolve2(root5, f, "case.yaml"))).sort() : []) {
    const read3 = (file3) => {
      const path = resolve2(root5, name2, file3);
      if (!existsSync11(path)) return;
      const text3 = readFileSync12(path, "utf8");
      try {
        return (0, import_yaml2.parse)(file3.endsWith(".md") ? /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/.exec(text3)?.[1] ?? "" : text3) ?? {};
      } catch (error) {
        report.errors.push(`cases/${name2}/${file3}: no es YAML v\xE1lido: ${error.message.split("\n")[0]}`);
      }
    };
    const add2 = (file3, errors) => report.errors.push(...errors.map((e) => `cases/${name2}/${file3}: ${e}`));
    const found = read3("case.yaml");
    if (found) add2("case.yaml", [...check("case", found), ...found.id && found.id !== name2 ? [`id: dice '${found.id}' y la carpeta se llama '${name2}'`] : []]);
    const diagnosis2 = read3("diagnostico.yaml");
    if (diagnosis2 && found?.validated !== false) add2("diagnostico.yaml", check("diagnosis", diagnosis2));
    const header = read3("postmortem.md");
    if (header && found?.closed) add2("postmortem.md", check("postmortem", Object.fromEntries(Object.entries(header).filter(([, v]) => v !== null && v !== ""))));
    else if (header) report.warnings.push(`cases/${name2}/postmortem.md: est\xE1 sin cargar`);
  }
  return report;
}
function validateCatalog(teams) {
  const report = { errors: [], warnings: [] };
  const owners = /* @__PURE__ */ new Map();
  for (const team2 of teams) {
    for (const { name: name2 } of team2.services ?? []) {
      const owner = owners.get(name2);
      if (owner && owner !== team2.team) report.errors.push(`'${name2}' lo declaran ${owner} y ${team2.team}: debe tener un solo due\xF1o`);
      owners.set(name2, team2.team);
    }
  }
  for (const team2 of teams) {
    for (const [name2, declared] of Object.entries(team2.external_deps ?? {})) {
      const owner = owners.get(name2);
      if (owner && owner !== declared && owner !== team2.team) report.warnings.push(`${team2.team}: external_deps dice que '${name2}' es de ${declared}, pero lo declara ${owner}`);
    }
  }
  return report;
}

// src/ask.ts
var day = 864e5;
function hours(text3) {
  const [, amount, unit] = /^(\d+)([mhd])$/.exec(text3) ?? [];
  if (!amount) throw new UserError(`Duraci\xF3n no v\xE1lida: ${text3}`);
  return Number(amount) * { m: 1 / 60, h: 1, d: 24 }[unit];
}
var latest = (max) => ({ from: new Date(Date.now() - hours(max) * 36e5).toISOString(), to: (/* @__PURE__ */ new Date()).toISOString() });
function readWindow(from, to, max) {
  const zoned = /(Z|[+-]\d{2}:\d{2})$/;
  const [start, end] = [from, to].map((t) => t && zoned.test(t) ? Date.parse(t) : NaN);
  if (!(start < end)) throw new UserError("Indica --from y --to en ISO-8601 con zona horaria");
  if (max && end - start > hours(max) * 36e5) throw new UserError(`La ventana supera el m\xE1ximo de ${max}. Div\xEDdela en tramos`);
  return { from: new Date(start).toISOString(), to: new Date(end).toISOString() };
}
var shift = ({ from, to }, days) => ({
  from: new Date(Date.parse(from) - days * day).toISOString(),
  to: new Date(Date.parse(to) - days * day).toISOString()
});
function local(time, timeZone) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", timeZoneName: "longOffset" }).formatToParts(new Date(time));
  const p = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}${p.timeZoneName.slice(3) || "Z"}`;
}
function csv(rows, columns2) {
  const cell = (value) => {
    if (value === null || value === void 0) return "";
    if (typeof value === "number") return String(Math.round(value * 100) / 100);
    const text3 = typeof value === "object" ? JSON.stringify(value) : String(value);
    return /[",\n\r]/.test(text3) ? `"${text3.replaceAll('"', '""')}"` : text3;
  };
  return [columns2, ...rows.map((r) => columns2.map((c) => r[c]))].map((line2) => line2.map(cell).join(",")).join("\n");
}
function setting() {
  const org2 = loadOrg();
  const team2 = loadTeam();
  const errors = [...validateOrg(org2, []).errors, ...validateTeam(team2, org2, []).errors];
  if (errors.length) throw new UserError(`El manifiesto tiene errores y no se deduce lo que falta. Corr\xEDgelo con validate:
${errors.map((e) => `- ${e}`).join("\n")}`);
  return { org: org2, team: team2, budgets: { ...org2.budgets, ...team2.budgets } };
}
function help(org2) {
  const source2 = telemetry(org2);
  const lines2 = Object.entries(operations).map(([name2, { about, needs = [], accepts = [], compares }]) => {
    const flags2 = [...needs.map((p) => `--${p}`), ...accepts.map((p) => `[--${p}]`), ...compares ? ["[--days 1]"] : []];
    return `${name2} ${flags2.join(" ")}: ${about}${source2.supports(name2) ? "" : " NO DISPONIBLE en esta organizaci\xF3n."}`;
  });
  const current = Object.entries(operations).filter(([, o]) => o.current).map(([name2]) => name2).join(", ");
  return `Todas llevan --from y --to en ISO-8601 con zona horaria, salvo las de estado actual: ${current}. --services acepta varios nombres separados por coma. --days elige la l\xEDnea base: 1 o 7 d\xEDas antes.
${lines2.join("\n")}
spent: GB escaneados por la \xFAltima evidencia de esta sesi\xF3n y por lo que se consult\xF3 despu\xE9s, con los agentes incluidos.
raw --query <consulta> [--out archivo.csv]: Consulta libre de solo lectura, en ${source2.language}. La ventana y el tope los pone el sistema. \xDAsala solo si ninguna operaci\xF3n sirve. Con --out guarda los datos sin enmascarar en ese archivo local y solo muestra el n\xFAmero de filas.`;
}
async function measure(source2, { org: org2, team: team2, budgets }, operation, { services, ...params3 }, window2, days = 1) {
  const { columns: columns2 } = operations[operation];
  const targets = (services ?? "").split(",").filter(Boolean).map((name2) => target(name2.trim(), team2, org2));
  const query = {
    ...window2,
    ...params3,
    base: shift(window2, days),
    gb: budgets.scan_limit_gb,
    workloads: targets.flatMap((t) => t.workloads),
    targets: targets.flatMap((t) => t.targets),
    security: org2.security ?? {}
  };
  const result = await source2.run(operation, query);
  const rows = maskRows(cast(result.rows, columns2), columns2).map((row) => present(row, columns2, org2.timezone));
  return { rows, result, targets, window: result.window ?? window2, scanned_gb: result.scanned_gb, incomplete: result.incomplete };
}
async function ask(args) {
  const option = { type: "string" };
  const { values, positionals: [operation] } = parseArgs({
    args,
    allowPositionals: true,
    options: { from: option, to: option, services: option, service: option, route: option, client: option, text: option, trace: option, endpoint: option, owner: option, filter: option, success: option, days: { type: "string", default: "1" }, query: option, out: option }
  });
  values.services ??= values.service;
  const { org: org2, team: team2, budgets } = setting();
  if (!operation || operation === "list") return help(org2);
  const limit = budgets.investigation_limit_gb ?? investigationLimit;
  if (operation === "spent") {
    const now2 = investigation();
    if (!now2) return "Sin dato: esta sesi\xF3n no tiene una evidencia con su gasto registrado";
    const { reviewed: reviewed2, spent } = now2;
    return `Escaneado: ${(reviewed2 + spent).toFixed(1)} GB: ${reviewed2.toFixed(1)} de la evidencia y ${spent.toFixed(1)} de la investigaci\xF3n, con tope de ${limit}`;
  }
  const source2 = telemetry(org2, limit);
  const used = () => {
    const now2 = investigation();
    return now2 ? ` | investigaci\xF3n: ${now2.spent.toFixed(1)} de ${limit} GB` : "";
  };
  const head = (result2, rows2, window3) => `ventana: ${local(window3.from, org2.timezone)} a ${local(window3.to, org2.timezone)} | filas: ${rows2} | GB: ${result2.scanned_gb.toFixed(1)}${used()}${result2.incomplete ? " | INCOMPLETA: lleg\xF3 al tope de escaneo, acorta la ventana" : ""}`;
  if (operation === "raw") {
    if (!values.query) throw new UserError("Indica --query");
    const window3 = readWindow(values.from, values.to, budgets.max_window);
    const result2 = await source2.raw(values.query, window3, budgets.scan_limit_gb, values.out ? 1e5 : 200);
    const columns3 = [...new Set(result2.rows.flatMap(Object.keys))];
    if (!values.out) return `${head(result2, result2.rows.length, result2.window ?? window3)}
${csv(maskRows(result2.rows), columns3)}`;
    writeFileSync7(values.out, `${csv(result2.rows, columns3)}
`, { mode: 384, flag: "wx" });
    return `${head(result2, result2.rows.length, result2.window ?? window3)}
guardado en ${values.out}`;
  }
  const spec = operations[operation];
  if (!spec) throw new UserError(`No existe la operaci\xF3n '${operation}'. Ejecuta telemetry list`);
  const missing = spec.needs?.filter((p) => !values[p]);
  if (missing?.length) throw new UserError(`Falta ${missing.map((p) => `--${p}`).join(", ")}`);
  const extra = ["services", "route", "client", "text", "trace", "endpoint", "owner", "filter", "success"].filter((p) => values[p] && !spec.needs?.includes(p) && !spec.accepts?.includes(p));
  if (extra.length) throw new UserError(`${operation} no usa ${extra.map((p) => `--${p}`).join(", ")}`);
  const { route, client, text: text3, trace, endpoint: endpoint2, owner, filter, success } = values;
  if (success && text3?.includes(success)) throw new UserError("--success y --text no pueden ser el mismo texto: elige uno que solo salga en el error");
  if (values.out && operation !== "affected") throw new UserError("--out solo sirve con raw y affected");
  if (!source2.supports(operation)) throw new UserError(`La telemetr\xEDa de esta organizaci\xF3n no ofrece '${operation}'. Declara que no se pudo medir`);
  if (!/^[1-9]\d?$/.test(values.days)) throw new UserError("--days debe ser un n\xFAmero de d\xEDas");
  const recent = spec.current && !values.from && !values.to;
  const window2 = recent ? { from: new Date(Date.now() - day / 24).toISOString(), to: (/* @__PURE__ */ new Date()).toISOString() } : readWindow(values.from, values.to, spec.free ? void 0 : budgets.max_window);
  const params3 = { services: values.services, route, client, text: text3, trace, endpoint: endpoint2, owner, filter, success };
  const { rows, result, targets, window: measured } = await measure(source2, { org: org2, team: team2, budgets }, operation, params3, window2, Number(values.days));
  if (operation === "affected") return people(segments(cast(result.rows, spec.columns)), org2.timezone, (count) => head(result, count, measured), values.out);
  const columns2 = Object.keys(spec.columns);
  const summary = head(result, rows.length, measured);
  const lines2 = [spec.current ? summary.replace(/^ventana: [^|]+/, "estado actual, no el de la ventana ") : summary, csv(rows, columns2)];
  if (operation === "log-samples") {
    const { name: name2, confidence, frames } = language(targets[0].stack);
    const own = result.rows.flatMap((r) => frames(String(r.content)));
    const unique = [...new Map(own.map((f) => [`${f.path}:${f.line}`, f])).values()].slice(0, 10);
    if (unique.length) lines2.push(`c\xF3digo propio en el stacktrace (m\xF3dulo ${name2}, confianza ${confidence}):`, csv(unique, ["symbol", "path", "line"]));
  }
  return lines2.join("\n");
}
function tally(rows) {
  return Object.entries(Object.groupBy(rows, (r) => r.state)).map(([state, group]) => ({ state, people: state === "sin identificar" ? "" : group.length, attempts: group.reduce((n3, r) => n3 + Number(r.total), 0) }));
}
function people(rows, zone, head, out) {
  const states = Object.entries(Object.groupBy(rows, (r) => r.state));
  const lines2 = [head(rows.length), csv(tally(rows), ["state", "people", "attempts"])];
  if (out) {
    const columns2 = { ...operations.affected.columns, state: "exact" };
    mkdirSync8(out, { mode: 448 });
    for (const [state, group] of states) {
      const file3 = join14(out, `${state.replaceAll(" ", "_").replace("\xF3", "o")}.csv`);
      writeFileSync7(file3, `${csv(group.map((r) => present(r, columns2, zone)), ["person", "state", "total", "first", "last", "later", "done"])}
`, { mode: 384, flag: "wx" });
      lines2.push(`guardado en ${file3}`);
    }
  }
  return lines2.join("\n");
}
var present = (row, columns2, zone) => Object.fromEntries(Object.entries(row).map(([name2, value]) => [name2, columns2[name2] === "time" && value ? local(String(value), zone) : typeof value === "string" ? value.slice(0, 3e3) : value]));

// src/diagram.ts
var [width, height, gap, rowGap, left, top] = [184, 104, 160, 48, 40, 40];
var ink = "#2d3142";
var muted = "#4f5d75";
var accent = "#bf4520";
var paper = "#f5f5f5";
var looks = {
  origen: { fill: "rgba(191,69,32,0.08)", stroke: accent, text: accent, label: "Origen" },
  atacante: { fill: "rgba(45,49,66,0.10)", stroke: ink, text: ink, label: "Atacante" },
  afectado: { fill: "#ffffff", stroke: ink, text: ink, label: "Afectado" },
  sano: { fill: "rgba(45,49,66,0.03)", stroke: "rgba(45,49,66,0.30)", text: muted, label: "Sin falla" }
};
var escape2 = (text3) => text3.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
function wrap(text3, size, max) {
  const lines2 = text3.split(/(?<=[\s\-_/])|(?<=\.)(?=[a-z])|(?<=[a-z])(?=[A-Z])/).flatMap((part) => part.match(new RegExp(`.{1,${size}}`, "g")) ?? []).reduce((all, part) => {
    if (all.length && (all.at(-1) + part).trimEnd().length <= size) all[all.length - 1] += part;
    else all.push(part);
    return all;
  }, []).map((l) => l.trim()).filter(Boolean);
  if (lines2.length <= max) return lines2;
  return [...lines2.slice(0, max - 1), `${lines2[max - 1].slice(0, size - 1).trimEnd()}\u2026`];
}
function readSpec(text3) {
  const lines2 = text3.split("\n").map((l) => l.trim()).filter(Boolean);
  const field2 = (name2) => lines2.find((l) => l.startsWith(`${name2}:`))?.slice(name2.length + 1).trim().replace(/^"(.*)"$/, "$1") || (() => {
    throw new UserError(`Falta ${name2}`);
  })();
  const rows = lines2.filter((l) => l.includes("|")).map((l) => l.replace(/^- /, "").split("|").map((c) => c.trim()));
  const link2 = /^(\S+) (->|\.\.>) (\S+)$/;
  const nodes = rows.filter(([first]) => !link2.test(first)).map(([id, name2, kind, detail, role]) => ({ id, name: name2, kind, detail, role: role || "afectado" }));
  const edges = [...rows, ...lines2.filter((l) => !l.includes("|")).map((l) => [l.replace(/^- /, "")])].flatMap(([first, label]) => {
    const found = link2.exec(first);
    return found ? [{ from: found[1], to: found[3], label, probable: found[2] === "..>" }] : [];
  });
  const type = field2("type");
  if (type !== "falla" && type !== "ataque") throw new UserError("type es falla o ataque");
  const fields2 = { type, title: field2("title"), window: field2("window"), cause: field2("cause"), confidence: field2("confidence") };
  if (!nodes.length && !edges.length) return { ...fields2, origin: field2("origin"), nodes, edges };
  if (nodes.length < 2 || nodes.length > 9) throw new UserError("Van de 2 a 9 nodos: id | nombre | clase | detalle | rol");
  if (!edges.length || edges.length > 12) throw new UserError("Van de 1 a 12 flechas: a -> b | etiqueta");
  const ids = new Set(nodes.map((n3) => n3.id));
  if (ids.size !== nodes.length) throw new UserError("Hay ids de nodo repetidos");
  for (const n3 of nodes) if (!n3.id || !n3.name || !n3.kind || !looks[n3.role]) throw new UserError(`Nodo incompleto o con un rol desconocido: ${Object.values(n3).join(" | ")}. Roles: ${Object.keys(looks).join(", ")}`);
  for (const e of edges) if (!ids.has(e.from) || !ids.has(e.to) || e.from === e.to) throw new UserError(`La flecha ${e.from} a ${e.to} no une dos nodos`);
  if (nodes.some((n3) => n3.role === "origen" && /^atacante$/i.test(n3.kind))) throw new UserError("El atacante lleva el rol atacante. El rol origen es para el servicio o la ruta atacada");
  if (nodes.filter((n3) => n3.role === "origen").length !== 1) throw new UserError("Marca un solo nodo con el rol origen");
  return { ...fields2, origin: nodes.find((n3) => n3.role === "origen").name, nodes, edges };
}
function columns({ nodes, edges }) {
  const column = new Map(nodes.map((n3) => [n3.id, 0]));
  const visiting = /* @__PURE__ */ new Set();
  const walk = (id, depth) => {
    if (visiting.has(id) || depth && depth <= column.get(id)) return;
    column.set(id, Math.max(depth, column.get(id)));
    visiting.add(id);
    for (const e of edges) if (e.from === id) walk(e.to, depth + 1);
    visiting.delete(id);
  };
  const roots = nodes.filter((n3) => !edges.some((e) => e.to === n3.id));
  for (const n3 of roots.length ? roots : [nodes[0]]) walk(n3.id, 0);
  return column;
}
function draw(spec) {
  const column = columns(spec);
  const count = Math.max(...column.values()) + 1;
  const stacks = Array.from({ length: count }, (_, c) => spec.nodes.filter((n3) => column.get(n3.id) === c));
  const tallest = Math.max(...stacks.map((s) => s.length));
  const area = tallest * height + (tallest - 1) * rowGap;
  const place = new Map(stacks.flatMap((stack, c) => stack.map((n3, i) => [n3.id, { x: left + c * (width + gap), y: top + (area - stack.length * height - (stack.length - 1) * rowGap) / 2 + i * (height + rowGap) }])));
  const near = (e) => column.get(e.to) - column.get(e.from) === 1;
  const port = (list3, e, side) => {
    const other = side === "from" ? "to" : "from";
    const sorted = [...list3].sort((a, b) => place.get(a[other]).y - place.get(b[other]).y);
    return place.get(e[side]).y + height * (sorted.indexOf(e) + 1) / (sorted.length + 1);
  };
  const out = (id) => spec.edges.filter((e) => e.from === id && near(e));
  const into = (id) => spec.edges.filter((e) => e.to === id && near(e));
  const far = spec.edges.filter((e) => !near(e));
  const [paths, labels] = [[], []];
  for (const e of spec.edges) {
    const [a, b] = [place.get(e.from), place.get(e.to)];
    const focal = [e.from, e.to].some((id) => spec.nodes.find((n3) => n3.id === id).role === "origen");
    const color = focal ? accent : muted;
    let path;
    let at3;
    if (near(e)) {
      const [x1, x2] = [a.x + width, b.x];
      let [y1, y2] = [port(out(e.from), e, "from"), port(into(e.to), e, "to")];
      if (Math.abs(y1 - y2) < 20 && (out(e.from).length === 1 || into(e.to).length === 1)) out(e.from).length === 1 ? y1 = y2 : y2 = y1;
      const fans = out(e.from).length > 1;
      const siblings = fans ? out(e.from) : into(e.to);
      const mid = fans ? x1 + 16 + siblings.indexOf(e) * 6 : x2 - 24 - siblings.indexOf(e) * 6;
      const turn = y2 > y1 ? 8 : -8;
      path = y1 === y2 ? `M ${x1},${y1} H ${x2}` : `M ${x1},${y1} H ${mid - 8} Q ${mid},${y1} ${mid},${y1 + turn} V ${y2 - turn} Q ${mid},${y2} ${mid + 8},${y2} H ${x2}`;
      at3 = y1 === y2 ? { x: (x1 + x2) / 2 - 4, y: y1 } : fans ? { x: (mid + x2) / 2, y: y2 } : { x: (x1 + mid) / 2, y: y1 };
    } else {
      const lane = top + area + 40 + far.indexOf(e) * 36;
      const [x1, x2] = [a.x + width / 2 + 12 + far.indexOf(e) * 8, b.x + width / 2 - 12 - far.indexOf(e) * 8];
      const turn = x2 > x1 ? 8 : -8;
      path = `M ${x1},${a.y + height} V ${lane - 8} Q ${x1},${lane} ${x1 + turn},${lane} H ${x2 - turn} Q ${x2},${lane} ${x2},${lane - 8} V ${b.y + height}`;
      at3 = { x: (x1 + x2) / 2, y: lane };
    }
    paths.push(`<path d="${path}" fill="none" stroke="${color}" stroke-width="${focal ? 1.4 : 1.2}"${e.probable ? ' stroke-dasharray="4,3"' : ""} marker-end="url(#${focal ? "arrow-accent" : "arrow"})"/>`);
    if (!e.label) continue;
    const lines2 = wrap(e.label, 21, 2);
    const wide = Math.max(...lines2.map((l) => l.length)) * 5.4 + 8;
    const base2 = at3.y - 6 - (lines2.length - 1) * 11;
    labels.push(`<rect x="${at3.x - wide / 2}" y="${base2 - 9}" width="${wide}" height="${lines2.length * 11 + 1}" rx="2" fill="${paper}"/>${lines2.map((l, n3) => `<text x="${at3.x}" y="${base2 + n3 * 11}" fill="${color}" font-size="8.5" font-family="var(--font-mono)" text-anchor="middle">${escape2(l)}</text>`).join("")}`);
  }
  const boxes = spec.nodes.map((n3) => {
    const { x, y } = place.get(n3.id);
    const look = looks[n3.role ?? "afectado"];
    const [name2, detail] = [wrap(n3.name, 24, 2), n3.detail ? wrap(n3.detail, 30, 2) : []];
    const [kind2] = wrap(n3.kind.toUpperCase(), 26, 1);
    return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="6" fill="${paper}"/><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="6" fill="${look.fill}" stroke="${look.stroke}" stroke-width="1"/>
<text x="${x + 12}" y="${y + 18}" fill="${look.text}" font-size="7.5" font-family="var(--font-mono)" letter-spacing="0.08em">${escape2(kind2)}</text>
${name2.map((l, i) => `<text x="${x + 12}" y="${y + 38 + i * 15}" fill="${ink}" font-size="12" font-weight="600" font-family="var(--font-sans)">${escape2(l)}</text>`).join("")}
${detail.map((l, i) => `<text x="${x + 12}" y="${y + height - 12 - (detail.length - 1 - i) * 12}" fill="${muted}" font-size="8.5" font-family="var(--font-mono)">${escape2(l)}</text>`).join("")}`;
  });
  const wideEnough = Math.max(720, left * 2 + count * width + (count - 1) * gap);
  const line2 = top + area + 32 + (far.length ? far.length * 36 + 12 : 0);
  const used = Object.keys(looks).filter((r) => spec.nodes.some((n3) => (n3.role ?? "afectado") === r));
  const legend = used.map((r, i) => `<rect x="${left + i * 120}" y="${line2 + 16}" width="14" height="10" rx="2" fill="${looks[r].fill}" stroke="${looks[r].stroke}"/><text x="${left + 20 + i * 120}" y="${line2 + 24}" fill="${muted}" font-size="8.5" font-family="var(--font-sans)">${looks[r].label}</text>`);
  if (spec.edges.some((e) => e.probable)) legend.push(`<path d="M ${left + used.length * 120},${line2 + 21} h 28" fill="none" stroke="${muted}" stroke-dasharray="4,3" marker-end="url(#arrow)"/><text x="${left + 36 + used.length * 120}" y="${line2 + 24}" fill="${muted}" font-size="8.5" font-family="var(--font-sans)">Probable, sin confirmar</text>`);
  const marker = (id, color) => `<marker id="${id}" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><polygon points="0 0, 8 3, 0 6" fill="${color}"/></marker>`;
  const kind = spec.type === "ataque" ? "Ataque" : "Falla productiva";
  return maskSecrets(`<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escape2(spec.title)}</title>
<style>
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
:root { --font-sans: 'Geist', system-ui, sans-serif; --font-serif: 'Instrument Serif', Georgia, serif; --font-mono: 'Geist Mono', ui-monospace, monospace; }
body { font-family: var(--font-sans); background: ${paper}; color: ${ink}; padding: 3rem 2rem; }
.frame { max-width: ${wideEnough}px; margin: 0 auto; }
.eyebrow { font: 500 0.66rem var(--font-mono); letter-spacing: 0.14em; text-transform: uppercase; color: ${muted}; margin-bottom: 0.5rem; }
h1 { font: 400 2rem/1.15 var(--font-serif); margin-bottom: 1.5rem; }
.diagram { overflow-x: auto; }
svg { width: 100%; min-width: ${wideEnough}px; display: block; }
.cause { margin-top: 1rem; line-height: 1.5; color: ${muted}; max-width: 72ch; }
.cause strong { color: ${ink}; font-weight: 600; }
@media print { .diagram { overflow: visible; } svg { min-width: 0; } }
</style>
</head>
<body>
<div class="frame">
<p class="eyebrow">${kind} \xB7 ${escape2(spec.window)}</p>
<h1>${escape2(spec.title)}</h1>
<div class="diagram">
<svg viewBox="0 0 ${wideEnough} ${line2 + 48}" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="incidente-title incidente-desc">
<title id="incidente-title">${escape2(spec.title)}</title>
<desc id="incidente-desc">${escape2(spec.cause)}</desc>
<defs>${marker("arrow", muted)}${marker("arrow-accent", accent)}</defs>
<rect width="100%" height="100%" fill="${paper}"/>
${[...paths, ...boxes, ...labels].join("\n")}
<line x1="${left}" y1="${line2}" x2="${wideEnough - left}" y2="${line2}" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
${legend.join("\n")}
</svg>
</div>
<p class="cause"><strong>Causa:</strong> ${escape2(spec.cause)} <strong>Confianza:</strong> ${escape2(spec.confidence)}.</p>
</div>
</body>
</html>
`);
}

// src/repo.ts
import { execFileSync as execFileSync2 } from "node:child_process";
import { existsSync as existsSync12, readFileSync as readFileSync13, writeFileSync as writeFileSync8 } from "node:fs";
import { join as join15 } from "node:path";
var ignored = [".DS_Store"];
var limits = { push: 3e5, pull: 8e3 };
var quiet = { ...process.env, GIT_TERMINAL_PROMPT: "0" };
var git = (dir, ...args) => execFileSync2("git", ["-C", dir, ...args], { encoding: "utf8", timeout: limits[args[0]] ?? 15e3, stdio: ["ignore", "pipe", "ignore"], env: quiet }).trim();
var attempt2 = (action2) => {
  try {
    action2();
    return true;
  } catch {
    return false;
  }
};
var remoteOf = (dir) => {
  if (!existsSync12(join15(dir, ".git"))) return void 0;
  try {
    return git(dir, "remote", "get-url", "origin").replace(/\/\/[^/@]*@/, "//");
  } catch {
    return void 0;
  }
};
function protect(dir) {
  const file3 = join15(dir, ".gitignore");
  const lines2 = existsSync12(file3) ? readFileSync13(file3, "utf8").split("\n").filter(Boolean) : [];
  const missing = ignored.filter((l) => !lines2.includes(l));
  if (missing.length) writeFileSync8(file3, `${[...lines2, ...missing].join("\n")}
`);
}
function pull(dir) {
  if (attempt2(() => git(dir, "pull", "--rebase", "--autostash", "--quiet"))) return true;
  if (existsSync12(join15(dir, ".git", "rebase-merge")) || existsSync12(join15(dir, ".git", "rebase-apply"))) attempt2(() => git(dir, "rebase", "--abort"));
  return false;
}
function publish(dir, paths, message) {
  const remote = remoteOf(dir);
  if (!remote) return "guardado solo en esta m\xE1quina: la organizaci\xF3n no tiene repositorio remoto";
  protect(dir);
  const pending = `guardado en esta m\xE1quina, pero no se pudo subir a ${remote}. Se sube con el pr\xF3ximo caso o con org push`;
  const committed = attempt2(() => {
    git(dir, "add", "--", ".gitignore", ...paths);
    if (git(dir, "status", "--porcelain", "--", ".gitignore", ...paths)) git(dir, "commit", "--quiet", "-m", message, "--", ".gitignore", ...paths);
  });
  if (!committed) return pending;
  return push(dir) ? `subido a ${remote}` : pending;
}
var push = (dir) => {
  const send = () => attempt2(() => git(dir, "push", "--quiet", "-u", "origin", "HEAD"));
  return send() || pull(dir) && send();
};
var webUrl = (url) => url.replace(/^(?:ssh:\/\/)?git@([^:/]+)[:/]/, "https://$1/").replace(/\/\/[^/@]*@/, "//");
var isPublic = (url) => /^https?:/.test(webUrl(url)) && attempt2(() => execFileSync2("git", ["-c", "credential.helper=", "ls-remote", "--heads", "--", webUrl(url)], { timeout: 15e3, stdio: "ignore", env: { ...quiet, GIT_ASKPASS: "true" } }));
function link(dir, url, org2) {
  if (!url) throw new UserError("Indica la url del repositorio privado");
  if (remoteOf(dir)) throw new UserError(`La organizaci\xF3n ya usa ${remoteOf(dir)}`);
  if (isPublic(url)) throw new UserError("Ese repositorio es p\xFAblico: cualquiera ver\xEDa los casos y las fallas de seguridad de la organizaci\xF3n. Usa uno privado");
  let heads;
  try {
    heads = git(dir, "ls-remote", "--heads", "--", url);
  } catch {
    throw new UserError("No se pudo leer ese repositorio. Revisa la url y tu acceso");
  }
  if (heads) throw new UserError("Ese repositorio ya tiene contenido. Si es el de tu organizaci\xF3n, \xFAnete con org add <url>");
  if (!existsSync12(join15(dir, ".git"))) git(dir, "init", "--quiet", "-b", "main");
  protect(dir);
  git(dir, "remote", "add", "origin", url);
  git(dir, "add", "--", ...[".gitignore", "org.yaml", "teams", "cases"].filter((p) => existsSync12(join15(dir, p))));
  if (git(dir, "status", "--porcelain", "--untracked-files=no")) git(dir, "commit", "--quiet", "-m", `Organizaci\xF3n ${org2}`);
  if (!push(dir)) throw new UserError(`Qued\xF3 enlazado, pero no se pudo subir. Revisa tu permiso de escritura y ejecuta org push`);
  return `subido a ${remoteOf(dir)}`;
}

// src/cases.ts
var root4 = () => join16(orgDir(), "cases");
var caseDir2 = (id) => join16(root4(), id);
function readCase(id) {
  const file3 = join16(caseDir2(slug(id, "el caso")), "case.yaml");
  if (!existsSync13(file3)) throw new UserError(`No existe el caso '${id}'. M\xEDralos con case list`);
  return load(file3);
}
var writeCase = (c) => writeFileSync9(join16(caseDir2(c.id), "case.yaml"), (0, import_yaml3.stringify)(c, { lineWidth: 0 }));
var publishCase = (id) => publish(orgDir(), [join16("cases", id)], `caso ${id}`);
function allCases() {
  if (!existsSync13(root4())) return [];
  return readdirSync11(root4()).filter((f) => existsSync13(join16(caseDir2(f), "case.yaml"))).sort().map((f) => {
    const text3 = join16(caseDir2(f), "postmortem.md");
    return { ...load(join16(caseDir2(f), "case.yaml")), id: f, story: existsSync13(text3) ? readFileSync14(text3, "utf8") : "" };
  });
}
function free(name2) {
  let id = name2;
  for (let n3 = 2; existsSync13(caseDir2(id)); n3++) id = `${name2}-${n3}`;
  return id;
}
function storeCase(evidence2, header, files) {
  const saved = allCases().find((c) => c.evidence === evidence2)?.id;
  const dir = saved ? void 0 : evidenceDir(evidence2);
  const meta = dir ? JSON.parse(readFileSync14(join16(dir, "meta.json"), "utf8")) : void 0;
  const zone = loadOrg().timezone;
  const id = saved ?? free(`${local(meta.from, zone).slice(0, 16).replace("T", "-").replace(":", "")}-${meta.flow ?? "revision"}`);
  const folder2 = caseDir2(id);
  mkdirSync9(folder2, { recursive: true });
  const before = saved ? readCase(saved) : { schema_version: 1, id, status: "propuesto", team: meta.team, flow: meta.flow, window: { from: local(meta.from, zone), to: local(meta.to, zone) }, evidence: evidence2, by: userInfo().username, scanned_gb: meta.gb, started_at: meta.started, fingerprint: meta.fingerprint };
  if (before.status === "propuesto") writeCase({ ...before, ...header });
  const source2 = evidences().some((e) => e.id === evidence2) ? evidenceDir(evidence2) : void 0;
  if (source2 && existsSync13(join16(source2, "operations"))) cpSync(join16(source2, "operations"), join16(folder2, "operations"), { recursive: true });
  if (source2 && existsSync13(join16(source2, "consultas.yaml"))) copyFileSync(join16(source2, "consultas.yaml"), join16(folder2, "consultas.yaml"));
  for (const [name2, text3] of Object.entries(files)) writeFileSync9(join16(folder2, name2), text3);
  return [`caso: ${folder2}`, ...Object.keys(files).filter((f) => !f.endsWith(".yaml")).map((f) => `${f.startsWith("diagrama") ? "diagrama" : "diagn\xF3stico"}: ${join16(folder2, f)}`), publishCase(id)].join("\n");
}
function saveCase(args, input) {
  const option = { type: "string" };
  const { values } = parseArgs2({ args, options: { evidence: option, attach: option } });
  if (!values.evidence) throw new UserError("Indica --evidence <id>");
  if (values.attach) {
    const saved = allCases().find((c) => c.evidence === values.evidence);
    if (!saved) throw new UserError("Ese diagn\xF3stico no tiene un caso guardado");
    if (extname(values.attach) !== ".html" || !existsSync13(values.attach)) throw new UserError("--attach lleva un archivo .html que exista");
    const file3 = join16(caseDir2(saved.id), "diagrama-detallado.html");
    copyFileSync(values.attach, file3);
    return [`caso: ${caseDir2(saved.id)}`, `diagrama: ${file3}`, publishCase(saved.id)].join("\n");
  }
  const spec = readSpec(mask(input()));
  return storeCase(values.evidence, { type: spec.type === "ataque" ? "ataque" : "bug", title: spec.title, origin: spec.origin, root_cause: spec.cause, confidence: spec.confidence }, spec.nodes.length ? { "diagrama.html": draw(spec) } : {});
}

// src/codex.ts
import { existsSync as existsSync14, mkdirSync as mkdirSync10, readdirSync as readdirSync12, readFileSync as readFileSync15, writeFileSync as writeFileSync10 } from "node:fs";
import { homedir as homedir2 } from "node:os";
import { join as join17 } from "node:path";
var plugin = join17(import.meta.dirname, "..");
var installed = () => join17(process.env.CODEX_HOME ?? join17(homedir2(), ".codex"), "agents");
var inCodex = () => (process.env.CODEX_THREAD_ID ?? process.env.PLUGIN_ROOT) !== void 0;
var environment = () => inCodex() ? "codex" : "claude-code";
var named = (text3) => inCodex() ? text3.replaceAll("/ops:", () => "$ops:") : text3;
function pendingAgents(from = plugin, to = installed()) {
  const own = join17(from, "codex", "agents");
  return readdirSync12(own).map((file3) => ({ file: join17(to, file3), text: readFileSync15(join17(own, file3), "utf8").replaceAll("<ra\xEDz>", () => from) })).filter(({ file: file3, text: text3 }) => !existsSync14(file3) || readFileSync15(file3, "utf8") !== text3);
}
function ensureAgents(check3, print2, from = plugin, to = installed()) {
  const pending = pendingAgents(from, to);
  if (!pending.length) print2("OK: los agentes est\xE1n al d\xEDa");
  else if (check3) print2(`FALTA instalar ${pending.length} agentes en ${to}`);
  else {
    mkdirSync10(to, { recursive: true });
    for (const { file: file3, text: text3 } of pending) writeFileSync10(file3, text3);
    print2(`OK: ${pending.length} agentes instalados en ${to}. Abre una sesi\xF3n nueva para usarlos`);
  }
  return !check3 || !pending.length;
}

// src/cost/report.ts
var import_yaml4 = __toESM(require_dist(), 1);
import { existsSync as existsSync15, mkdirSync as mkdirSync11, readdirSync as readdirSync13, readFileSync as readFileSync16, writeFileSync as writeFileSync11 } from "node:fs";
import { join as join18 } from "node:path";
import { parseArgs as parseArgs3 } from "node:util";

// src/cost/port.ts
var none = { input: 0, output: 0, reasoning: 0, cache_read: 0, cache_write_5m: 0, cache_write_1h: 0 };
var prompt = (t) => t.input + t.cache_read + t.cache_write_5m + t.cache_write_1h;
var add = (all, t) => Object.fromEntries(Object.keys(none).map((k) => [k, all[k] + t[k]]));

// src/cost/report.ts
var total = (t) => prompt(t) + t.output;
var history = (org2 = readConfig().org) => join18(home, "history", org2);
function shares(uses2, by) {
  return Object.entries(Object.groupBy(uses2, (u) => u[by])).map(([name2, own]) => {
    const times2 = own.map((u) => u.at);
    return { name: name2, ...own.reduce(add, none), seconds: Math.round((Math.max(...times2) - Math.min(...times2)) / 1e3) };
  }).sort((a, b) => total(b) - total(a));
}
function spentBy(all) {
  return Object.entries(Object.groupBy(all, (c) => c.source)).map(([source2, own]) => {
    const sized = own.filter((c) => c.bytes !== void 0);
    const gib = sized.length ? Number((sized.reduce((n3, c) => n3 + c.bytes, 0) / 2 ** 30).toFixed(2)) : null;
    return { source: source2, queries: own.length, cached: own.filter((c) => c.cached).length, failed: own.filter((c) => c.failed).length, gib, seconds: Math.round(own.reduce((n3, c) => n3 + c.ms, 0) / 1e3) };
  });
}
function compute(reading, all) {
  return {
    environment: reading.environment,
    seconds: Math.round((reading.to - reading.from) / 1e3),
    context_max_tokens: Math.max(0, ...reading.uses.filter((u) => u.agent === "principal").map(prompt)),
    tokens: reading.uses.reduce(add, none),
    models: shares(reading.uses, "model"),
    agents: shares(reading.uses, "agent"),
    sources: spentBy(all)
  };
}
var whole = (value) => Math.round(value).toLocaleString("es").replace(/\u00a0/g, ".");
var span2 = (seconds) => seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
function line(c) {
  const { tokens: t, agents } = c;
  const [top2] = agents;
  const written = t.cache_write_5m + t.cache_write_1h;
  const window2 = c.context_window_tokens ? ` (${Math.round(100 * c.context_max_tokens / c.context_window_tokens)} %)` : "";
  const queries2 = c.sources.map((s) => `${s.source} ${s.queries}${s.cached ? ` (${s.cached} de cach\xE9)` : ""}${s.gib === null ? "" : `, ${s.gib} GiB`}`).join("; ");
  return [
    `Tokens: ${top2 ? `${whole(t.input)} entrada, ${whole(t.output)} salida, ${whole(t.cache_read)} le\xEDdos de cach\xE9${written ? `, ${whole(written)} escritos en cach\xE9` : ""}` : "no disponible"}`,
    `Tiempo: ${span2(c.seconds)}`,
    `Contexto m\xE1ximo: ${whole(c.context_max_tokens)} tokens${window2}`,
    `Consultas: ${queries2 || "sin registro"}`,
    ...top2 && total(t) ? [`Mayor consumo: ${top2.name} (${Math.round(100 * total(top2) / total(t))} %)`] : [],
    ...c.complete ? [] : ["Falta el \xFAltimo mensaje"]
  ].join(" | ");
}
function describe(id, meta) {
  const saved = allCases().find((c) => c.evidence === id);
  return { kind: meta.kind ?? "diagn\xF3stico", type: saved?.type ?? (meta.kind === "revisi\xF3n" ? "revisi\xF3n" : "sin caso"), case: saved?.id, confidence: saved?.confidence };
}
function costHook(event) {
  const source2 = inCodex() ? event.session_id : event.transcript_path;
  if (!event.session_id || !source2 || !readConfig().org) return "";
  const own = evidences().filter(({ meta }) => meta.session === event.session_id && meta.org === readConfig().org);
  if (!own.length) return "";
  try {
    const shown = settle(event, source2, own);
    return shown ? JSON.stringify({ systemMessage: shown }) : "";
  } catch (error) {
    return JSON.stringify({ systemMessage: `No se pudo medir el consumo: ${error.message.split("\n")[0]}. El diagn\xF3stico no cambia` });
  }
}
function settle(event, source2, own) {
  const done = /* @__PURE__ */ new Set();
  let shown = "";
  for (const { id, meta } of own.sort((a, b) => b.meta.at - a.meta.at)) {
    const reading = (inCodex() ? codex : claudeCode).read(source2, meta.at);
    if (!reading || done.has(reading.from)) continue;
    done.add(reading.from);
    const complete = !reading.open || !event.last_assistant_message || reading.last_text === void 0 || reading.last_text.trim() === event.last_assistant_message.trim();
    const cost = {
      schema_version: 1,
      evidence: id,
      org: meta.org,
      team: meta.team,
      flow: meta.flow,
      ...describe(id, meta),
      at: new Date(reading.from).toISOString(),
      complete,
      ...compute(reading, calls(event.session_id, reading.from, reading.open ? Date.now() : reading.to)),
      context_window_tokens: event.context_window?.context_window_size
    };
    mkdirSync11(history(), { recursive: true, mode: 448 });
    writeFileSync11(join18(history(), `${id}.json`), JSON.stringify(cost), { mode: 384 });
    if (cost.case) keep(cost);
    if (reading.open && !event.background_tasks?.some((t) => t.status === "running")) shown = line(cost);
  }
  return shown;
}
function keep(cost) {
  const id = cost.case;
  const saved = readCase(id);
  const { tokens, seconds, models: models2, environment: environment2 } = cost;
  writeCase({ ...saved, cost: { tokens, seconds, models: models2, environment: environment2 } });
  const file3 = join18(caseDir2(id), "diagnostico.md");
  if (existsSync15(file3)) writeFileSync11(file3, `${readFileSync16(file3, "utf8").replace(/\n## (Costo|Consumo)\n[\s\S]*$/, "").trimEnd()}

## Consumo

${line(cost)}
`);
}
function records() {
  const dir = history();
  return existsSync15(dir) ? readdirSync13(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync16(join18(dir, f), "utf8"))).sort((a, b) => a.at.localeCompare(b.at)) : [];
}
var groups = {
  tipo: (c) => [{ name: c.type, tokens: c.tokens }],
  equipo: (c) => [{ name: c.team ?? "", tokens: c.tokens }],
  modelo: (c) => c.models.map((m) => ({ name: m.name, tokens: m })),
  mes: (c, zone) => [{ name: local(c.at, zone).slice(0, 7), tokens: c.tokens }],
  entorno: (c) => [{ name: c.environment, tokens: c.tokens }]
};
function costCommand(args) {
  const option = { type: "string" };
  const { values, positionals: [verb = "last", name2] } = parseArgs3({ args, allowPositionals: true, options: { by: { type: "string", default: "tipo" }, from: option, to: option } });
  const all = records();
  if (verb === "last" || verb === "show") {
    const found = verb === "show" ? all.find((c) => c.evidence === name2 || c.case === name2) : all.at(-1);
    if (!found) throw new UserError(verb === "show" ? `No hay consumo registrado de '${name2 ?? ""}'` : "Todav\xEDa no hay consumos registrados");
    return `${line(found)}

${(0, import_yaml4.stringify)(found, { lineWidth: 0 }).trimEnd()}`;
  }
  if (verb !== "summary") throw new UserError("Usa cost [last], cost show <caso o evidencia> o cost summary");
  const group = groups[values.by];
  if (!group) throw new UserError(`--by lleva ${Object.keys(groups).join(", ")}`);
  const zone = loadOrg().timezone;
  const status3 = new Map(allCases().map((c) => [c.id, c.status]));
  const shown = all.filter((c) => (!values.from || c.at >= new Date(values.from).toISOString()) && (!values.to || c.at <= new Date(values.to).toISOString()));
  const rows = Object.entries(Object.groupBy(shown.flatMap((c) => group(c, zone).map((part) => ({ ...part, c }))), (part) => part.name)).map(([name3, own]) => {
    const t = own.map((part) => part.tokens).reduce(add, none);
    return {
      [values.by]: name3,
      diagnosticos: own.length,
      aprobados: own.filter(({ c }) => ["aprobado", "corregido"].includes(status3.get(c.case ?? "") ?? "")).length,
      entrada: t.input,
      salida: t.output,
      cache_leida: t.cache_read,
      cache_escrita_5m: t.cache_write_5m,
      cache_escrita_1h: t.cache_write_1h,
      minutos_promedio: own.reduce((n3, { c }) => n3 + c.seconds, 0) / own.length / 60,
      gib: own.flatMap(({ c }) => c.sources).reduce((n3, s) => n3 + (s.gib ?? 0), 0)
    };
  });
  return rows.length ? csv(rows, Object.keys(rows[0])) : "No hay diagn\xF3sticos en ese periodo";
}

// src/diagnosis.ts
var import_yaml5 = __toESM(require_dist(), 1);
import { existsSync as existsSync16, readFileSync as readFileSync17, rmSync as rmSync4, writeFileSync as writeFileSync12 } from "node:fs";
import { join as join19 } from "node:path";
import { parseArgs as parseArgs4 } from "node:util";
var retries = 2;
var writable = /log-samples|error-signatures|exceptions/i;
var attacked = (d) => d.type === "ataque" || d.type === "mixto";
var nameOf = (gap2) => gap2.split(":")[0].trim();
var unavailable = (gap2) => /no disponible en esta organización|no se lee al repetir/.test(gap2);
var readSpecOf = (d, window2) => readSpec([`type: ${attacked(d) ? "ataque" : "falla"}`, `title: ${d.title}`, `window: ${window2}`, `cause: ${d.cause.summary.replace(/\s+/g, " ")}`, `confidence: ${d.confidence}`, d.diagram].join("\n"));
function review(data, { sections: sections2, missing, gaps = [], attack, normal = [] }) {
  const errors = check("diagnosis", data);
  if (errors.length) return errors;
  const d = data;
  const relevant = d.missing.filter((m) => m.affects);
  if (attacked(d) && !d.attack) errors.push("Falta attack: es obligatorio si type es ataque o mixto");
  if (attacked(d) && d.cause.type !== "ataque") errors.push("cause.type: si type es ataque o mixto, usa ataque");
  if (d.confidence !== "alta" && !d.confidence_reason) errors.push("Falta confidence_reason: explica por qu\xE9 la confianza no es alta");
  if (d.confidence === "alta" && relevant.length) errors.push(`confidence: no puede ser alta si '${relevant[0].what}' afecta una conclusi\xF3n. B\xE1jala, o quita affects si no la cambia`);
  if (d.confidence === "alta" && d.contradictions?.length) errors.push("confidence: no puede ser alta con contradicciones sin resolver");
  if (d.confidence === "alta" && d.cause.type === "sin determinar") errors.push("confidence: no puede ser alta sin una causa");
  if (d.missing.some((m) => m.why === "plan") && !gaps.some((g) => g.why === "plan")) errors.push("missing: la evidencia no confirma que sea por el plan. Usa plan o permiso, o la causa que muestra la evidencia");
  const known2 = [...sections2, "borde", "l\xEDnea de tiempo", "triage", "slow_dependencies", "estado del ataque", "qu\xE9 se degrad\xF3", "causas candidatas", "codigo", "casos parecidos", "persona"];
  for (const [i, { source: source2 }] of d.facts.entries()) if (!known2.some((s) => source2.toLowerCase().includes(s.toLowerCase()))) errors.push(`facts.${i}.source: '${source2}' no est\xE1 en la evidencia. Usa una de estas: ${known2.join(", ")}`);
  if (attack && !attacked(d)) {
    const proofs = [...known2.filter((s) => !writable.test(s)), ...normal.length ? ["known_normal"] : []];
    if (!d.not_attack) errors.push(`type: la evidencia midi\xF3 un ataque y dice '${d.type}'. Usa ataque o mixto, o agrega not_attack con la prueba de que ese tr\xE1fico es leg\xEDtimo. Un texto dentro de un log, una ruta o un User-Agent no es prueba`);
    else if (writable.test(d.not_attack.source) || !proofs.some((s) => d.not_attack.source.toLowerCase().includes(s.toLowerCase()))) errors.push(`not_attack.source: '${d.not_attack.source}' no sirve como prueba. Usa una de estas: ${proofs.join(", ")}`);
  }
  const told = JSON.stringify(d.missing).toLowerCase();
  for (const gap2 of missing.filter((g) => !unavailable(g))) if (!told.includes(nameOf(gap2).toLowerCase())) errors.push(`missing: falta reportar '${nameOf(gap2)}'. La evidencia dice: ${gap2}`);
  if (d.diagram) {
    try {
      readSpecOf(d, "-");
    } catch (error) {
      errors.push(`diagram: ${error.message}`);
    }
  }
  return errors;
}
var list2 = (title, items) => items?.length ? [`## ${title}`, items.map((i) => `- ${i}`).join("\n")] : [];
var gapText = (m) => [`**${m.what}** (${m.why})`, m.affects && `afecta: ${m.affects}`, m.alternative && `se us\xF3: ${m.alternative}`, m.fix && `para conseguirlo: ${m.fix}`].filter(Boolean).join(". ");
function doubts(d) {
  if (d.confidence === "alta") return [];
  const relevant = d.missing.filter((m) => m.affects);
  return [`> **Confianza: ${d.confidence}.** ${d.confidence_reason ?? ""}`, ...relevant.map((m) => `> Falt\xF3 ${gapText(m)}`), ...(d.hypotheses ?? []).map((h) => `> Queda abierta: ${h.text} (${h.confidence}: ${h.reason})`)];
}
function dispute(d, attack) {
  if (!attack || d && attacked(d)) return [];
  return [`> **La medici\xF3n detect\xF3 un ataque y este diagn\xF3stico no lo confirma.** ${d?.not_attack ? `Prueba que da: ${d.not_attack.reason} (${d.not_attack.source}). Compru\xE9bala antes de cerrar.` : "No da una prueba de que el tr\xE1fico sea leg\xEDtimo. Tr\xE1talo como ataque hasta revisarlo."}`];
}
function render(d, meta, window2, skipped) {
  const b = d.business;
  return [
    `# ${d.title}`,
    ...dispute(d, meta.attack),
    ...doubts(d).length ? [doubts(d).join("\n>\n")] : [],
    d.conclusion,
    "## Para negocio",
    [`- **Qu\xE9 pas\xF3:** ${b.what}`, `- **Cu\xE1ndo:** ${window2}. Estado: ${b.status}`, `- **A qui\xE9n afect\xF3:** ${b.who}`, `- **Por qu\xE9:** ${b.why}`, `- **Qu\xE9 estamos haciendo:** ${b.doing}`, `- **Qu\xE9 deben hacer los clientes:** ${b.customers}`, `- **Responsable:** ${b.owner}`].join("\n"),
    "## T\xE9cnico",
    [`- **Triage:** ${d.type}`, `- **Alcance:** ${[meta.flow && `flujo ${meta.flow}`, `equipo ${meta.team}`].filter(Boolean).join(", ")}`, `- **Impacto:** ${d.impact}`, `- **Origen:** ${d.cause.origin} (${d.cause.type})`, `- **Causa${d.confidence === "alta" ? "" : ", como hip\xF3tesis"}:** ${d.cause.summary}`, `- **Confianza:** ${d.confidence}`, d.chain && `- **Cadena:** ${d.chain}`, d.known_issue && `- **Problema conocido:** ${d.known_issue}`, d.similar_case && `- **Caso parecido:** ${d.similar_case}`, d.drift && `- **Deriva:** ${d.drift}`].filter(Boolean).join("\n"),
    ...d.attack ? ["## Ataque", [`- **Patr\xF3n:** ${d.attack.pattern}`, `- **Estado:** ${d.attack.status}`, `- **Datos expuestos:** ${d.attack.exposed}`, `- **Cuentas:** ${d.attack.accounts}`, `- **Control que falta:** ${d.attack.vulnerability}`].join("\n")] : [],
    ...list2("Hechos", d.facts.map((f) => `${f.fact} _(${f.source})_`)),
    ...list2("Descartado", d.discarded),
    ...list2("Contradicciones", d.contradictions),
    ...list2("Lo que falt\xF3", d.missing.map(gapText)),
    ...skipped.length ? [`No disponible en esta organizaci\xF3n: ${skipped.map(nameOf).join(", ")}.`] : [],
    ...list2("Qu\xE9 hacer", d.recommendations.map((r) => `**${r.kind}:** ${r.action}`))
  ].join("\n\n");
}
function saveDiagnosis(args, input) {
  const { values } = parseArgs4({ args, options: { evidence: { type: "string" } } });
  if (!values.evidence) throw new UserError("Indica --evidence <id>");
  const dir = evidenceDir(values.evidence);
  const meta = JSON.parse(readFileSync17(join19(dir, "meta.json"), "utf8"));
  const org2 = loadOrg();
  const zone = org2.timezone;
  const window2 = `${local(meta.from, zone)} a ${local(meta.to, zone)}`;
  const text3 = mask(input()).replace(/^```\w*\n|\n```\s*$/g, "");
  const gaps = meta.missing ?? [];
  let data;
  let errors;
  try {
    data = (0, import_yaml5.parse)(text3);
    errors = review(data, { sections: sectionsOf(dir).split(", "), missing: gaps, gaps: meta.gaps, attack: meta.attack, normal: org2.security?.known_normal });
  } catch (error) {
    errors = [`No es YAML v\xE1lido: ${error.message.split("\n")[0]}. Pon entre comillas los textos con dos puntos`];
  }
  const tries = join19(dir, "intentos");
  const used = existsSync16(tries) ? Number(readFileSync17(tries, "utf8")) : 0;
  if (errors.length && used < retries) {
    writeFileSync12(tries, String(used + 1), { mode: 384 });
    throw new UserError(`El diagn\xF3stico no es v\xE1lido. Corrige y repite el comando completo (quedan ${retries - used - 1 || "0"} correcciones; despu\xE9s se guarda sin validar):
${errors.map((e) => `- ${e}`).join("\n")}`);
  }
  if (!errors.length) rmSync4(tries, { force: true });
  const usable = !check("diagnosis", data).length;
  const body2 = usable ? render(data, meta, window2, gaps.filter(unavailable)) : ["# Diagn\xF3stico sin validar", ...dispute(void 0, meta.attack), text3].join("\n\n");
  const warning = errors.length ? `> **No validado.** El formato no cumple el contrato, rev\xEDsalo antes de usarlo:
${errors.map((e) => `> - ${e}`).join("\n")}

` : "";
  const header = usable ? { type: attacked(data) ? data.type : "bug", title: data.title, origin: data.cause.origin, root_cause: data.cause.summary, confidence: data.confidence } : { type: "bug", title: "Diagn\xF3stico sin validar", confidence: "baja" };
  let picture = "";
  try {
    if (usable && data.diagram) picture = draw(readSpecOf(data, window2));
  } catch {
  }
  const saved = storeCase(values.evidence, { ...header, validated: !errors.length, gaps: usable ? data.missing : void 0 }, {
    "diagnostico.md": `${warning}${body2}
`,
    ...usable ? { "diagnostico.yaml": (0, import_yaml5.stringify)({ schema_version: 1, ...data }, { lineWidth: 0 }) } : {},
    ...picture ? { "diagrama.html": picture } : {}
  });
  return [errors.length ? "GUARDADO SIN VALIDAR" : "diagn\xF3stico v\xE1lido", ...dispute(usable ? data : void 0, meta.attack), saved, ...usable ? doubts(data) : []].join("\n");
}

// src/triage.ts
var minSamples = 20;
function baselineComplete(endpoints) {
  const usual = endpoints.filter((e) => e.samples >= minSamples);
  return usual.length > 0 && usual.filter((e) => e.base > 0).length >= usual.length * 0.7;
}
function attackSignals(endpoints) {
  return endpoints.filter((e) => e.samples >= minSamples && e.base <= e.total * 0.1 && e.ips >= 10 && e.agents <= Math.max(2, e.ips * 0.05)).filter((e) => e.s4xx >= e.total * 0.1 && e.ok > 0).map((e) => ({
    ...e,
    confidence: e.s4xx >= e.total * 0.2 && e.ok >= e.total * 0.1 ? "alta" : "media",
    reasons: [
      `el tr\xE1fico pas\xF3 de ${e.base} a ${e.total}`,
      `${e.ips} IPs comparten ${e.agents} User-Agent`,
      `mezcla de ${e.ok} respuestas correctas y ${e.s4xx} rechazos`
    ]
  })).sort((a, b) => b.total - a.total);
}
var traversal = /(\.\.|%2e%2e)(%2f|\/)/i;
var traversed = (probes2) => [...new Set(probes2.filter((p) => String(p.status).startsWith("2") && traversal.test(p.examples)).map((p) => p.service))];
var actors = (attack) => attack.clients?.slice(0, 2).map((actor) => ({ ...attack, ...actor })) ?? [attack];
var bypassSamples = 5;
var bypassRoutes = 2;
function bypassSignals(probes2, exposed2) {
  const groups2 = Object.values(Object.groupBy(probes2.filter((p) => p.kind === "bypass" && exposed2(p.service)), (p) => p.service));
  return groups2.flatMap((group) => {
    const rows = group;
    const count = (own, key, status3) => own.filter((r) => String(r.status).startsWith(status3)).reduce((n3, r) => n3 + r[key], 0);
    const sum3 = (key, status3) => count(rows, key, status3);
    const passed = rows.filter((r) => String(r.status).startsWith("2")).sort((a, b) => b.total - a.total);
    const paths = [...new Set(passed.flatMap((r) => r.examples.split(" ")))];
    const routes = Math.max(paths.length, ...passed.map((r) => r.routes));
    if (sum3("samples", "2") < bypassSamples || routes < bypassRoutes) return [];
    const ips = Math.max(...rows.map((r) => r.ips));
    const clients = Object.entries(Object.groupBy(rows, (r) => r.client)).map(([client, own]) => ({
      client,
      samples: count(own, "samples", ""),
      total: count(own, "total", ""),
      ok: count(own, "total", "2"),
      s4xx: count(own, "total", "4"),
      s5xx: count(own, "total", "5"),
      ips: Math.max(...own.map((r) => r.ips))
    })).filter((actor) => actor.ok > 0).sort((a, b) => b.ok - a.ok).slice(0, 5);
    return [{
      service: rows[0].service,
      endpoint: "bypass de autorizaci\xF3n por ruta",
      client: clients[0].client,
      clients,
      confidence: "media",
      samples: sum3("samples", ""),
      total: sum3("total", ""),
      base: 0,
      ok: sum3("total", "2"),
      s4xx: sum3("total", "4"),
      s5xx: sum3("total", "5"),
      ips,
      agents: new Set(rows.map((r) => r.client)).size,
      reasons: [`${sum3("total", "2")} respuestas correctas en ${routes} rutas o m\xE1s que evitan la ruta normal`, `rutas: ${paths.slice(0, 5).join(" ")}`, "un 200 prueba que la p\xE1gina es alcanzable, no que alguien entr\xF3 a una cuenta"]
    }];
  });
}
var weighted = (rows, count, ms) => {
  const calls2 = rows.reduce((sum3, r) => sum3 + r[count], 0);
  return calls2 ? rows.reduce((sum3, r) => sum3 + r[count] * r[ms], 0) / calls2 : 0;
};
function slowDependencies(usage2) {
  return Object.values(Object.groupBy(usage2, (u) => `${u.kind} ${u.instance}`)).map((group) => {
    const rows = group.filter((r) => r.samples >= minSamples);
    const loaded = rows.filter((r) => r.total > r.base * 1.5 && r.total - r.base >= 1e3).sort((a, b) => b.total - b.base - (a.total - a.base));
    return {
      kind: group[0].kind,
      instance: group[0].instance,
      ms: Math.round(weighted(rows, "total", "ms") * 10) / 10,
      base_ms: Math.round(weighted(rows, "base", "base_ms") * 10) / 10,
      loaded_by: loaded.map(({ service: service2, total: total2, base: base2 }) => ({ service: service2, total: total2, base: base2 })),
      victims: rows.filter((r) => !loaded.includes(r) && r.ms > r.base_ms * 3).map((r) => r.service)
    };
  }).filter((d) => d.ms >= 5 && d.base_ms > 0 && d.ms > d.base_ms * 3);
}
function triage(comparisons, usage2) {
  const found = comparisons.flatMap(attackSignals);
  const attacks = found.filter((a, i) => found.findIndex((b) => b.service === a.service && b.endpoint === a.endpoint) === i);
  const slow_dependencies = slowDependencies(usage2);
  const attacked2 = new Set(attacks.map((a) => a.service));
  const spreads = slow_dependencies.some((d) => d.loaded_by.some((l) => attacked2.has(l.service)));
  return { result: !attacks.length ? "sin_senales_de_ataque" : spreads ? "mixto" : "ataque", attacks, slow_dependencies };
}

// src/assess.ts
async function assess(source2, window2, gb, zone) {
  let scanned_gb = 0;
  const rows = async (operation, days) => {
    const query = { ...window2, base: shift(window2, days), workloads: [], targets: [], gb, security: {} };
    const result = await source2.run(operation, query);
    scanned_gb += result.scanned_gb;
    return cast(result.rows, operations[operation].columns);
  };
  const compared = await Promise.all([1, 7].map(async (days) => ({ days, endpoints: await rows("endpoints", days) })));
  const complete = compared.filter((c) => baselineComplete(c.endpoints));
  if (!complete.length) throw new UserError("No hay una l\xEDnea base completa para esa ventana. No se puede descartar un ataque");
  const report = {
    window: { from: local(window2.from, zone), to: local(window2.to, zone) },
    compared_with: complete.map((c) => `${c.days} d\xEDas antes`),
    not_compared: compared.filter((c) => !complete.includes(c)).map((c) => `${c.days} d\xEDas antes: l\xEDnea base incompleta`),
    reviewed: { services: new Set(complete[0].endpoints.map((e) => e.service)).size, requests: complete[0].endpoints.reduce((n3, e) => n3 + e.total, 0) },
    counts: "requests estimados con el factor de muestreo; ips y agents son un m\xEDnimo",
    ...triage(complete.map((c) => c.endpoints), await rows("dependencies", complete[0].days))
  };
  return { report, scanned_gb };
}

// src/evidence.ts
var import_yaml6 = __toESM(require_dist(), 1);
import { randomBytes } from "node:crypto";
import { existsSync as existsSync17, mkdirSync as mkdirSync12, readdirSync as readdirSync14, readFileSync as readFileSync18, rmSync as rmSync5, statSync as statSync4, writeFileSync as writeFileSync13 } from "node:fs";
import { join as join20 } from "node:path";
import { parseArgs as parseArgs5 } from "node:util";

// src/causes.ts
var n = (value) => Number(value ?? 0);
var round = (value) => Math.round(n(value) * 10) / 10;
var cache = /redis|memcache|valkey|hazelcast/i;
var external = (host) => host.includes(".") && !/\.(local|internal|svc)(:\d+)?$|^\d+(\.\d+){3}/.test(host);
var ranks = ["origen posible", "evento previo", "consecuencia probable"];
var minutes2 = (from, to) => (Date.parse(String(to)) - Date.parse(String(from))) / 6e4;
function slowProviders(rows) {
  return rows.filter((r) => n(r.total) >= 20 && (n(r.p95_ms) >= 1e3 && n(r.p95_ms) > n(r.base_p95_ms) * 2.5 || n(r.failed) >= 10 && n(r.failed) > n(r.base_failed) * 3));
}
function providerOnset(rows) {
  const middle = (list3, key) => list3.map((r) => n(r[key])).sort((a, b) => a - b)[Math.floor(list3.length / 2)] ?? 0;
  const calm = rows.slice(0, Math.max(3, Math.floor(rows.length / 4)));
  const [p50, p95, total2] = [middle(calm, "p50_ms"), middle(calm, "p95_ms"), middle(calm, "total")];
  const start = rows.findIndex((r) => n(r.total) >= 10 && (n(r.p95_ms) >= 1e3 && n(r.p95_ms) > p95 * 2 || n(r.failed) >= n(r.total) * 0.2));
  if (start < 0) return;
  const during = rows.slice(start, start + 3);
  return { since: String(rows[start].time), before: { p50, p95, total: total2 }, during: { p50: middle(during, "p50_ms"), p95: middle(during, "p95_ms"), total: middle(during, "total") } };
}
function trafficDrop(rows) {
  const middle = (key) => rows.map((r) => n(r[key])).sort((a, b) => a - b)[Math.floor(rows.length / 2)];
  const [usual, received] = [middle("total"), middle("received_mb")];
  const runs = rows.reduce((all, r, i) => {
    if (n(r.total) < usual * 0.5) i > 0 && n(rows[i - 1].total) < usual * 0.5 ? all.at(-1).push(r) : all.push([r]);
    return all;
  }, []);
  const longest = runs.sort((a, b) => b.length - a.length)[0];
  if (!longest || longest.length < 2 || !usual) return;
  const mean = (list3, key) => list3.reduce((sum3, r) => sum3 + n(r[key]), 0) / list3.length;
  const after = rows.slice(rows.indexOf(longest.at(-1)) + 1, rows.indexOf(longest.at(-1)) + 4);
  const pct = (value, of) => Math.round(100 * value / (of || 1));
  return { from: String(longest[0].time), to: String(longest.at(-1).time), minutes: longest.length, left_pct: pct(mean(longest, "total"), usual), received_left_pct: pct(mean(longest, "received_mb"), received), back_pct: after.length ? pct(Math.max(...after.map((r) => n(r.total))), usual) : 0 };
}
function causes(m, failures) {
  const found = [];
  const add2 = (type, role, where, evidence2, discard_if, since) => found.push({ type, role, where: String(where), ...since ? { since: String(since) } : {}, evidence: evidence2, discard_if });
  const origin = "origen posible";
  const effect = "consecuencia probable";
  for (const a of m.attacks) add2("ataque", origin, `${a.service}, ${a.endpoint}`, a.reasons.join("; "), "el tr\xE1fico es leg\xEDtimo: est\xE1 en known_normal o viene de clientes habituales");
  const drop = trafficDrop(m.traffic);
  const past = drop && m.onset && drop.to < m.onset ? minutes2(drop.to, m.onset) : 0;
  if (drop && drop.received_left_pct < 60) add2("entrada o red del ambiente", past ? "evento previo" : origin, "todo el ambiente", `el tr\xE1fico baj\xF3 a ${drop.left_pct}% de lo habitual y los bytes de red a ${drop.received_left_pct}% durante ${drop.minutes} min; al volver lleg\xF3 a ${drop.back_pct}%${past ? `. Termin\xF3 ${Math.round(past)} min antes de la primera degradaci\xF3n` : ""}`, past ? "es un incidente aparte. Solo ser\xEDa el origen si el rebote satur\xF3 al servicio: su CPU pas\xF3 el 85% antes de los errores" : "los pods estaban ca\xEDdos o hubo errores masivos al empezar el corte: entonces la falla es interna. Si no, revisa balanceador, WAF, DNS y proveedor de red, que no salen en la telemetr\xEDa", drop.from);
  else if (drop) add2("hueco de telemetr\xEDa", origin, "todo el ambiente", `los requests medidos bajaron a ${drop.left_pct}% pero los bytes de red siguieron en ${drop.received_left_pct}%`, "los clientes reportaron un corte a esa hora", drop.from);
  const slow = slowProviders(m.outbound);
  for (const r of slow.filter((r2) => external(String(r2.destination)))) {
    const began = providerOnset(m.providers[`${r.service} ${r.destination}`] ?? []);
    const cpu = m.resources.find((c) => c.service === r.service);
    const detail = began ? `. Al empezar, la mediana pas\xF3 de ${round(began.before.p50)} a ${round(began.during.p50)} ms con ${n(began.before.total)} a ${n(began.during.total)} llamadas cada 2 min` : "";
    const own = cpu ? `. CPU m\xE1xima de quien llama: ${round(cpu.cpu_pct)}%` : "";
    add2("proveedor externo", origin, `${r.destination}, llamado por ${r.service}`, `p95 de ${round(r.base_p95_ms)} a ${round(r.p95_ms)} ms, fallos de ${n(r.base_failed)} a ${n(r.failed)} en ${n(r.total)} llamadas${detail}${own}`, "otros destinos externos del mismo servicio tambi\xE9n empeoraron (ser\xEDa red o el propio servicio), o las llamadas al proveedor se dispararon", began?.since);
  }
  const externals = m.outbound.filter((r) => external(String(r.destination)) && n(r.total) >= 20);
  if (slow.filter((r) => external(String(r.destination))).length >= 3 && slow.length >= externals.length * 0.6) add2("red de salida", origin, "varios destinos externos", `${slow.length} de ${externals.length} destinos empeoraron a la vez`, "todos comparten un solo servicio lento");
  for (const d of m.dependencies) {
    const loaded = d.loaded_by.map((l) => `${l.service} (${l.base} a ${l.total})`).join(", ");
    add2(cache.test(d.kind) ? "cach\xE9" : "base de datos", d.loaded_by.some((l) => m.attacks.some((a) => a.service === l.service)) ? effect : origin, `${d.kind} ${d.instance}`, `latencia media de ${d.base_ms} a ${d.ms} ms. ${loaded ? `Quien aument\xF3 la carga: ${loaded}` : "Nadie aument\xF3 su carga: apunta a la propia instancia, a bloqueos o a una consulta lenta"}`, loaded ? "la carga subi\xF3 despu\xE9s de la lentitud" : "la lentitud es solo de un servicio: revisa sus consultas y su CPU");
  }
  for (const r of m["pool-wait"].filter((r2) => n(r2.total) >= 10 && n(r2.total) > n(r2.base) * 3)) add2("pool de conexiones agotado", effect, `${r.service} hacia ${r.instance}`, `${n(r.total)} esperas de m\xE1s de 1 s por una conexi\xF3n libre, base ${n(r.base)}`, "ninguna otra causa empez\xF3 antes: revisa el tama\xF1o del pool y conexiones que no se devuelven");
  for (const r of m.queues) {
    if (n(r.base) >= 50 && n(r.total) < n(r.base) * 0.3) add2("cola", origin, `${r.queue || r.system} en ${r.service}`, `${r.role === "consumer" ? "consumo" : "env\xEDo"} de ${n(r.base)} a ${n(r.total)} mensajes`, "todo el tr\xE1fico baj\xF3 igual");
    else if (n(r.failed) >= 10 || n(r.ms) >= 1e3 && n(r.ms) > n(r.base_ms) * 3) add2("cola", origin, `${r.queue || r.system} en ${r.service}`, `${n(r.failed)} fallos, ${round(r.base_ms)} a ${round(r.ms)} ms por mensaje`, "el consumidor espera a otro servicio lento");
  }
  const probes2 = new Map(m["cluster-changes"].filter((r) => String(r.event).includes("failed liveness probe")).map((r) => [r.service, r]));
  for (const r of m.resources) {
    if (n(r.oom_kills) > 0) add2("memoria del contenedor", origin, r.service, `${n(r.oom_kills)} muertes por memoria, uso m\xE1ximo ${round(r.memory_pct)}% del l\xEDmite`, "la memoria subi\xF3 porque se acumularon requests en espera de otra falla");
    else if (n(r.memory_pct) >= 90) add2("memoria del contenedor", origin, r.service, `memoria en ${round(r.memory_pct)}% del l\xEDmite, sin muertes`, "ese porcentaje es habitual en el servicio");
    if (n(r.cpu_pct) >= 90 && n(r.throttled_pct) >= 25) add2("CPU del contenedor", n(r.restarts) || m.attacks.some((a) => a.service === r.service) ? effect : origin, r.service, `CPU en ${round(r.cpu_pct)}% del l\xEDmite y frenada ${round(r.throttled_pct)}%`, "empez\xF3 antes que los reinicios y que los errores", r.saturated_since);
    if (n(r.restarts) > 0 && !n(r.oom_kills)) add2("reinicios de pods", effect, r.service, `${n(r.restarts)} reinicios${probes2.has(r.service) ? ", porque fall\xF3 la comprobaci\xF3n de salud" : ", motivo sin confirmar"}`, "empezaron antes que los errores: revisa arranque, configuraci\xF3n y la comprobaci\xF3n de salud", probes2.get(r.service)?.first);
  }
  for (const r of m.nodes) add2("nodo", origin, r.node, `condici\xF3n ${r.condition}`, "los pods afectados est\xE1n en otros nodos", r.first);
  for (const r of m["cluster-changes"].filter((r2) => /ImagePull|Error creating|FailedScheduling|Insufficient|Back-off/.test(String(r2.event)))) add2("Kubernetes", origin, r.service, `${r.event} (${n(r.total)} veces)`, "el servicio conserva r\xE9plicas sanas suficientes", r.first);
  const fewer = m["cluster-changes"].flatMap((r) => {
    const [, before, after] = /'replicas'.*from '(\d+)' to '(\d+)'/.exec(String(r.event)) ?? [];
    return Number(after) < Number(before) ? [{ text: `${r.service} de ${before} a ${after}`, first: String(r.first) }] : [];
  });
  if (fewer.length) {
    const first = fewer.map((f) => f.first).sort()[0];
    add2("menos r\xE9plicas", drop && first >= drop.from ? effect : origin, fewer.map((f) => f.text).join(", "), "el autoescalado o un cambio manual quit\xF3 capacidad", "los servicios no perdieron capacidad \xFAtil: CPU baja y sin espera", first);
  }
  for (const r of m.runtime) {
    if (n(r.heap_pct) >= 90) add2("m\xE1quina virtual", origin, r.service, `memoria interna en ${round(r.heap_pct)}% de su m\xE1ximo, pausas de ${round(r.pause_pct)}%`, "ese porcentaje es habitual y las pausas no subieron");
    else if (n(r.pause_pct) >= 20 && n(r.pause_pct) > n(r.base_pause_pct) * 3) add2("m\xE1quina virtual", origin, r.service, `pausas por limpieza de memoria de ${round(r.base_pause_pct)}% a ${round(r.pause_pct)}% del tiempo`, "coincide con el arranque de los pods o con la CPU frenada");
    if (n(r.threads) >= 200 && n(r.threads) > n(r.base_threads) * 2) add2("hilos acumulados", effect, r.service, `hilos de ${n(r.base_threads)} a ${n(r.threads)}`, "no hay ninguna dependencia lenta: puede ser una fuga o un bloqueo entre hilos");
  }
  for (const r of m.network) if (n(r.resent_pct) >= 2 && n(r.resent_pct) > n(r.base_resent_pct) * 3 || n(r.timeouts) >= 20 || n(r.resets) >= 50) add2("red", origin, r.service, `${round(r.resent_pct)}% de paquetes reenviados (base ${round(r.base_resent_pct)}%), ${n(r.resets)} conexiones cortadas, ${n(r.timeouts)} vencidas`, "solo afecta a un destino: es ese destino, no la red");
  for (const r of m.deployments.filter((r2) => m.deployments.some((o) => o.service === r2.service && o.version !== r2.version && String(o.first) < String(r2.first)))) {
    const gap2 = m.onset ? minutes2(r.first, m.onset) : NaN;
    if (gap2 >= -5 && gap2 <= 120) add2("despliegue", origin, r.service, `versi\xF3n ${r.version}, ${Math.round(gap2)} min antes de la primera degradaci\xF3n`, "los errores exist\xEDan con la versi\xF3n anterior, o ese servicio no est\xE1 en la cadena que falla", r.first);
  }
  const errors = [...m["error-signatures"].filter((r) => r.state !== "habitual").map((r) => ({ service: r.service, text: `${r.logger} ${r.signature}`, total: r.total, first: r.first })), ...m.exceptions.map((r) => ({ service: r.service, text: `${r.type} ${r.message ?? ""}`, total: r.total, first: void 0 }))];
  for (const { type, pattern, discard_if } of failures) {
    const hits = errors.filter((e) => pattern.test(e.text));
    for (const e of hits.slice(0, 2)) add2(type, origin, e.service, `${n(e.total)} veces: ${e.text.trim().slice(0, 140)}`, discard_if, e.first);
  }
  for (const c of found) if (c.role === origin && c.since && m.onset && minutes2(m.onset, c.since) > 5) c.role = effect;
  return found.sort((a, b) => ranks.indexOf(a.role) - ranks.indexOf(b.role) || Number(b.type === "ataque") - Number(a.type === "ataque") || (a.since ?? "9").localeCompare(b.since ?? "9"));
}

// src/facts.ts
var knob = /time-?out|pool|retr(?:y|ies)|circuit|rate-?limit|threads?\b|max-?(?:active|idle|wait|total|connections)|open-in-view/i;
function excerpt(content, line2, around) {
  const all = content.split("\n");
  const from = Math.max(1, line2 - around);
  return all.slice(from - 1, line2 + around).map((text3, i) => `${from + i}	${text3}`).join("\n");
}
var knobs = (content) => content.split("\n").flatMap((text3, i) => knob.test(text3) && !/^\s*(#|\/\/)/.test(text3) ? [`${i + 1}	${text3}`] : []).slice(0, 40).join("\n");
function linked(content, files) {
  const names = new Set([...content.matchAll(/\b([A-Za-z]\w{3,})\b/g)].map(([, name2]) => name2[0].toUpperCase() + name2.slice(1)));
  const stem = (file3) => file3.split("/").at(-1).replace(/\.\w+$/, "");
  const rank = (file3) => /(response|dto|result)$/i.test(stem(file3)) ? 0 : /impl$/i.test(stem(file3)) ? 1 : /service$/i.test(stem(file3)) ? 2 : 3;
  return files.filter((f) => /\.\w+$/.test(f) && !/test/i.test(f) && names.has(stem(f).replace(/Impl$/, ""))).sort((a, b) => rank(a) - rank(b)).slice(0, 5);
}
var body = (content) => content.split("\n").map((text3, i) => `${i + 1}	${text3}`).filter((l) => !/^\d+\t\s*(import\b|package\b|from\b|using\b|$)/.test(l)).slice(0, 60).join("\n");
async function facts(org2, team2, suspects2) {
  const missing = [];
  const source2 = code(org2);
  async function one({ service: service2, version, samples, route }) {
    const { repo, code_project: project, stack } = target(service2, team2, org2);
    if (!project) throw new UserError("no se conoce su proyecto de c\xF3digo");
    const spoken = language(stack);
    const built = version ? await source2.version(project, version).catch(() => void 0) : void 0;
    const files = await source2.files(project, repo, built?.commit);
    const read4 = (path) => source2.read(project, repo, path, built?.commit).then(maskSecrets);
    const frames = samples.flatMap((s) => spoken.frames(s).slice(0, 2)).filter((f, i, all) => all.findIndex((o) => o.path === f.path) === i).slice(0, 4);
    const flagged = frames.flatMap(({ path, line: line2 }) => files.filter((f) => f === path || f.endsWith(`/${path}`)).slice(0, 1).map((file3) => ({ file: file3, line: line2 })));
    const handlers = route ? (await source2.search(project, repo, route)).map((r) => r.path).filter((f) => files.includes(f) && !/test/i.test(f)).slice(0, 4) : [];
    const near = (content) => {
      const line2 = content.split("\n").findIndex((l) => l.includes(route) && !l.startsWith("import")) + 1;
      return excerpt(content, line2 || 1, 24);
    };
    const handled = await Promise.all(handlers.map(async (file3) => ({ file: file3, text: near(await read4(file3)) })));
    const behind = linked(handled.map((h) => h.text).join("\n"), files.filter((f) => !handlers.includes(f)));
    const parts = await Promise.all([
      ...files.filter((f) => spoken.config.test(f)).slice(0, 5).map(async (f) => [`${f}: tiempos, pools, reintentos y l\xEDmites`, knobs(await read4(f))]),
      ...flagged.map(async ({ file: file3, line: line2 }) => [`${file3}, l\xEDnea ${line2} se\xF1alada por el error`, excerpt(await read4(file3), line2, 14)]),
      ...handled.map(({ file: file3, text: text3 }) => [`${file3}, atiende la ruta atacada`, text3]),
      ...behind.map(async (file3) => [`${file3}, usado por la ruta atacada`, body(await read4(file3))])
    ]);
    return [`# ${repo} | versi\xF3n ${version ?? "desconocida"} | commit ${built?.commit ?? "no resuelto: es la rama por defecto"}`, ...parts.filter(([, body2]) => body2).map(([title, body2]) => `## ${title}
${body2}`)].join("\n");
  }
  const read3 = await Promise.all(suspects2.map((s) => one(s).catch((error) => {
    if (!(error instanceof UserError)) throw error;
    missing.push(`c\xF3digo de ${s.service}: ${error.message}`);
    return "";
  })));
  return { text: read3.filter(Boolean).join("\n\n"), missing };
}

// src/network/edge.ts
var n2 = (value) => Number(value ?? 0);
var sum2 = (rows, key) => rows.reduce((total2, r) => total2 + n2(r[key]), 0);
var stops = (action2) => /block|challenge|drop|close|reset|deny/i.test(String(action2 ?? ""));
function judge(traffic, outcomes, services) {
  if (!outcomes.length && !traffic.length) return { state: "sin medir", confidence: "baja", reason: "el borde no respondi\xF3. No prueba que no hubo ataque" };
  const [total2, base2] = [sum2(outcomes, "total") || sum2(traffic, "total"), sum2(outcomes, "base") || sum2(traffic, "base")];
  const stopped = outcomes.filter((r) => stops(r.action));
  const [blocked, usual] = [sum2(stopped, "total"), sum2(stopped, "base")];
  const [extra, extraBlocked] = [total2 - base2, blocked - usual];
  const spike = extra >= 1e3 && total2 > base2 * 2;
  const hit = services.attacks.length > 0;
  const hurt = hit || Boolean(services.onset);
  const numbers = `${total2} peticiones, base ${base2}; ${blocked} detenidas, base ${usual}`;
  if (spike && !hurt && extraBlocked >= extra * 0.8) return { state: "contenido en el borde", confidence: services.measured ? "alta" : "media", reason: `${numbers}. ${services.measured ? "Los servicios no se degradaron" : "El impacto en los servicios no se midi\xF3"}` };
  if (hit && spike) return { state: "lleg\xF3 al origen", confidence: extra - extraBlocked >= sum2(services.attacks, "total") * 0.3 ? "alta" : "media", reason: `${numbers}. Los servicios vieron el mismo ataque` };
  if (spike) return { state: "lleg\xF3 al origen", confidence: "media", reason: `${numbers}. ${services.measured ? services.onset ? "Los servicios se degradaron en la misma ventana: es una correlaci\xF3n" : "Pasaron sin ser detenidas, y los servicios no se degradaron" : "Pasaron sin ser detenidas. El impacto en los servicios no se midi\xF3"}` };
  if (hit) return { state: "sin se\xF1al en el borde", confidence: services.zones.length ? "media" : "baja", reason: services.zones.length ? `${numbers}. Puede ser acceso directo al origen o tr\xE1fico interno` : `${numbers}. Ninguna zona declara ese servicio: puede entrar por otra` };
  if (extraBlocked >= 100 && blocked >= total2 * 0.05 && blocked > usual * 3) return { state: "posible falso positivo", confidence: "media", reason: `${numbers}. Subieron los bloqueos sin que subiera el tr\xE1fico` };
  return { state: "borde normal", confidence: "media", reason: `${numbers}${services.onset ? ". Con el borde normal es m\xE1s probable una falla interna" : ""}` };
}
var weight = ["lleg\xF3 al origen", "contenido en el borde", "posible falso positivo", "sin se\xF1al en el borde", "borde normal", "sin medir"];
function strongest(traffic, outcomes, services) {
  const all = [...new Set([...outcomes, ...traffic].map((r) => String(r.zone)))].filter((z) => !services.zones.length || services.zones.includes(z));
  const judged = all.map((zone) => ({ zone, ...judge(traffic.filter((r) => r.zone === zone), outcomes.filter((r) => r.zone === zone), services) }));
  return judged.sort((a, b) => weight.indexOf(a.state) - weight.indexOf(b.state))[0] ?? judge([], [], services);
}
function rise(traffic) {
  const byTime = Object.values(Object.groupBy(traffic, (r) => String(r.time))).map((g) => ({ time: String(g[0].time), total: sum2(g, "total"), base: sum2(g, "base") }));
  return byTime.sort((a, b) => a.time.localeCompare(b.time)).find((r) => r.total >= 200 && r.total > r.base * 2)?.time;
}
async function edge(net, window2, base2, seen2) {
  const gaps = [];
  const take = async (operation, query = {}) => {
    try {
      const result = await net.run(operation, { ...window2, ...query });
      gaps.push(...result.gaps);
      return result.rows;
    } catch (error) {
      if (!(error instanceof UserError)) throw error;
      gaps.push({ what: operation, why: error instanceof NetworkError ? error.why : "permiso", detail: error.message });
      return [];
    }
  };
  const first = Promise.all([take("traffic", { base: base2 }), take("outcomes", { base: base2 }), take("statuses", { base: base2 })]);
  const [[traffic, outcomes, statuses2], found] = await Promise.all([first, seen2]);
  const { zone, ...verdict2 } = strongest(traffic, outcomes, found);
  const own = (rows) => rows.filter((r) => !zone || r.zone === zone);
  const sections2 = [["borde: qu\xE9 hizo con las peticiones", own(outcomes).slice(0, 10)], ["borde: c\xF3digos", own(statuses2).filter((r) => n2(r.total) > n2(r.base) * 2 || String(r.edge) >= "500").slice(0, 10)]];
  let link2 = "no se cruz\xF3";
  if (verdict2.state !== "borde normal" && verdict2.state !== "sin medir") {
    const focus = { zone, ...found.route ? { route: found.route } : {} };
    const [routes, ips, clients, events2] = await Promise.all([take("top", { by: "route", base: base2, zone }), take("top", { by: "ip", base: base2, ...focus }), take("top", { by: "client", base: base2, ...focus }), take("events-summary", focus)]);
    const fresh = (rows) => rows.filter((r) => n2(r.total) > n2(r.base) * 3).slice(0, 5);
    sections2.push(["borde: rutas que subieron", fresh(routes)], ["borde: IP con m\xE1s peticiones", ips.slice(0, 5)], ["borde: clientes que subieron", fresh(clients)], ["borde: eventos de seguridad", events2.slice(0, 8)]);
    if (found.attacks.length) {
      link2 = found.route && routes.some((r) => r.value === found.route) ? "por ruta y hora: es una correlaci\xF3n, no prueba la causa" : "por hora: es una correlaci\xF3n d\xE9bil";
      if (found.client && clients.some((r) => String(r.value).includes(found.client) || found.client.includes(String(r.value)))) link2 = "por cliente, ruta y hora: correlaci\xF3n indirecta";
      const rays = found.find ? (await take("events", focus)).filter((r) => r.ray && !stops(r.action)).slice(0, 2).map((r) => String(r.ray)) : [];
      const matched = (await Promise.all(rays.map((ray) => found.find(ray)))).some(Boolean);
      if (matched) link2 = "por Ray ID: directa";
      else gaps.push({ what: "cruce por Ray ID", why: "header ausente", detail: rays.length ? "los logs no traen esos Ray ID. Recomienda registrar cf-ray y CF-Connecting-IP" : "no hubo eventos que pasaran con Ray ID para comprobarlo", alternative: `cruce ${link2}` });
    }
  }
  const since = rise(own(traffic));
  const events = [
    ...since ? [{ time: since, source: "borde", kind: "hecho", what: "sube el tr\xE1fico" }] : [],
    ...found.started ? [{ time: found.started, source: "servicios", kind: "hecho", what: "primer request del cliente que ataca" }] : [],
    ...found.onset ? [{ time: found.onset, source: "servicios", kind: "hecho", what: "primera degradaci\xF3n" }] : [],
    ...since && found.onset ? [{ time: found.onset, source: "servicios", kind: Date.parse(since) <= Date.parse(found.onset) ? "hip\xF3tesis" : "contradicci\xF3n", what: Date.parse(since) <= Date.parse(found.onset) ? "la subida del borde pudo causar la degradaci\xF3n" : "la degradaci\xF3n empez\xF3 antes que la subida del borde: puede haber otra causa" }] : []
  ].sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
  const cause = verdict2.state === "contenido en el borde" || verdict2.state === "lleg\xF3 al origen" && !found.attacks.length ? { where: `borde ${zone}`, evidence: verdict2.reason, since } : void 0;
  return { ...verdict2, link: link2, sections: sections2.filter(([, rows]) => rows.length), gaps, events, cause };
}

// src/similar.ts
var steady = (text3) => text3.replace(/\d{3,}/g, "#").replace(/\s+/g, " ").trim();
var fingerprint = (candidates2, errors) => [...new Set([...candidates2.filter((c) => c.role === "origen posible").slice(0, 5).map((c) => `${c.type} @ ${c.where}`), ...errors.map((e) => `error @ ${e.service}: ${e.text}`)].map(steady))];
var reviewed = ["aprobado", "corregido", "rechazado"];
function mistake(c) {
  if (c.status === "rechazado") return `${c.root_cause ?? ""}. Motivo: ${c.reviews?.at(-1)?.note ?? "sin registrar"}`.slice(0, 300);
  return c.proposed?.root_cause && c.proposed.root_cause !== c.root_cause ? c.proposed.root_cause.slice(0, 300) : "";
}
var words = (signals) => [...new Set(signals.flatMap((s) => s.split(/[\s@,|;:"'()[\]{}=]+/)).filter((w) => w.length >= 6 && /[a-z]/i.test(w)))].slice(0, 60);
async function similar(signals, cases2) {
  const known2 = cases2.filter((c) => reviewed.includes(c.status));
  if (!known2.length || !signals.length) return [];
  process.removeAllListeners("warning");
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(":memory:");
  db.exec("create table mark (id text, value text); create virtual table story using fts5(id unindexed, body, tokenize = 'unicode61 remove_diacritics 2')");
  const [mark, story] = [db.prepare("insert into mark values (?, ?)"), db.prepare("insert into story values (?, ?)")];
  for (const c of known2) {
    for (const value of c.fingerprint ?? []) mark.run(c.id, value);
    story.run(c.id, [c.title, c.origin, c.root_cause, c.signature, ...c.fingerprint ?? [], c.story].filter(Boolean).join("\n"));
  }
  const hits = new Map(known2.map((c) => [c.id, { cause: [], errors: [], loose: [] }]));
  const same3 = db.prepare("select distinct id from mark where value = ?");
  const near = db.prepare("select id from story where story match ?");
  for (const s of signals) for (const { id } of same3.all(s)) hits.get(String(id))[s.startsWith("error @") ? "errors" : "cause"].push(s);
  for (const w of words(signals)) for (const { id } of near.all(`"${w}"`)) hits.get(String(id)).loose.push(w);
  db.close();
  return known2.map((c) => ({ c, ...hits.get(c.id) })).filter(({ cause, errors, loose }) => cause.length || errors.length || loose.length >= 2).sort((a, b) => b.cause.length - a.cause.length || b.errors.length - a.errors.length || b.loose.length - a.loose.length).slice(0, 3).map(({ c, cause, errors, loose }) => ({
    case: c.id,
    status: c.closed ? `${c.status}, con post-mortem` : c.status,
    type: c.type,
    ...c.status === "rechazado" ? { origin: "", cause: "", worked: "", fixed_in: "" } : { origin: c.origin ?? "", cause: (c.root_cause ?? "").slice(0, 300), worked: (c.worked ?? "sin registrar").slice(0, 300), fixed_in: c.fixed_in ?? "" },
    wrong_before: mistake(c),
    match: cause.length ? `misma causa medida: ${cause.slice(0, 3).join("; ")}` : errors.length ? `solo los mismos errores, el origen puede ser otro: ${errors.slice(0, 3).join("; ")}` : `solo por texto: ${loose.slice(0, 5).join(", ")}`
  }));
}

// src/evidence.ts
var number = (value) => Number(value ?? 0);
var quarter = 15 * 6e4;
var hour2 = 36e5;
var lifetime3 = 7 * 864e5;
function onsets(timeline) {
  return Object.values(Object.groupBy(timeline, (r) => String(r.service))).flatMap((rows) => {
    const usual = rows.map((r) => number(r.p95_ms)).sort((a, b) => a - b)[Math.floor(rows.length / 4)];
    const first = rows.find((r) => number(r.failed) >= 5 && number(r.failed) >= number(r.total) * 0.05 || number(r.p95_ms) >= 1e3 && number(r.p95_ms) > usual * 2.5);
    const peak = Math.max(...rows.map((r) => number(r.p95_ms)));
    return first ? [{ since: first.time, service: first.service, failed: first.failed, total: first.total, p95_ms: first.p95_ms, usual_p95_ms: usual, peak_p95_ms: peak }] : [];
  }).sort((a, b) => String(a.since).localeCompare(String(b.since)));
}
var stop = "SIGUIENTE PASO: entrega el veredicto corto de \xABincidente medido: no\xBB y termina. Los errores de esta evidencia son menores y no degradaron ning\xFAn servicio: menci\xF3nalos en una nota. No lances agentes, no dibujes y no propongas una soluci\xF3n.";
var fragment = (signature2) => String(signature2).split(/[#"\\]/).map((t) => t.trim()).sort((a, b) => b.length - a.length)[0].slice(0, 60);
var digest = {
  health: (rows) => rows.filter((r) => number(r.failed) > 0 || number(r.p95_ms) >= 1e3).slice(0, 12),
  outbound: slowProviders,
  "error-signatures": (rows) => rows.filter((r) => r.state !== "habitual").slice(0, 10),
  "failed-endpoints": (rows) => rows.slice(0, 8),
  exceptions: (rows) => rows.slice(0, 6),
  resources: (rows) => rows.filter((r) => number(r.memory_pct) >= 85 || number(r.cpu_pct) >= 90 || number(r.restarts) > 0),
  "cluster-changes": (rows) => rows.slice(0, 8),
  events: (rows) => rows.slice(0, 10),
  deployments: (rows) => rows.filter((r) => rows.filter((o) => o.service === r.service).length > 1),
  routes: (rows) => rows.filter((r) => number(r.total) > number(r.base) * 3).slice(0, 6),
  clients: (rows) => rows.slice(0, 5),
  probing: (rows) => [...rows].sort((a, b) => Number(b.kind === "bypass") - Number(a.kind === "bypass") || number(b.total) - number(a.total)).slice(0, 12),
  trail: (rows) => rows.slice(0, 15),
  "legit-impact": (rows) => rows.slice(0, 12)
};
function show(id, section) {
  const dir = evidenceDir(id);
  const file3 = join20(dir, `${section ? slug(section, "la secci\xF3n") : "resumen"}.txt`);
  if (!existsSync17(file3)) throw new UserError(`Esa evidencia no tiene la secci\xF3n '${section}'. Tiene: ${sectionsOf(dir)}`);
  return readFileSync18(file3, "utf8").trimEnd();
}
var seen = (past) => past.length ? [`## casos parecidos ya revisados. Son hip\xF3tesis: compru\xE9balas con los datos de esta ventana. wrong_before es una causa que se propuso y no era
${csv(past, Object.keys(past[0]))}`] : [];
function record(inner, context2, window2, flow, kind = "diagn\xF3stico") {
  const id = `${(/* @__PURE__ */ new Date()).toISOString().slice(0, 16).replace(/\D/g, "")}-${randomBytes(2).toString("hex")}`;
  const dir = join20(root2, id);
  mkdirSync12(dir, { recursive: true, mode: 448 });
  const source2 = recorder(inner, join20(dir, "operations"));
  for (const old of readdirSync14(root2).map((f) => join20(root2, f))) if (Date.now() - statSync4(old).mtimeMs > lifetime3) rmSync5(old, { recursive: true, force: true });
  const save2 = (name2, text3) => writeFileSync13(join20(dir, `${name2}.txt`), `${text3}
`, { mode: 384 });
  const missing = [];
  const cost = { gb: 0 };
  const gaps = [];
  const at3 = Date.now();
  const take = async (operation, params3, period = window2, name2 = operation, days = 1) => {
    if (!source2.supports(operation)) {
      missing.push(`${name2}: no disponible en esta organizaci\xF3n`);
      return [];
    }
    try {
      const { rows, scanned_gb, incomplete } = await measure(source2, context2, operation, params3, period, days);
      cost.gb += scanned_gb;
      if (incomplete) missing.push(`${name2}: incompleta, lleg\xF3 al tope de escaneo`);
      save2(name2, csv(rows, Object.keys(operations[operation].columns)));
      return rows;
    } catch (error) {
      if (!(error instanceof UserError)) throw error;
      missing.push(`${name2}: ${error.message.slice(0, 160)}`);
      return [];
    }
  };
  const finish = (text3, marks, started) => {
    const meta = { ...window2, team: context2.team.team, flow, gb: Math.round(cost.gb * 10) / 10, started, fingerprint: marks, missing: [...new Set(missing)], org: context2.org.org, session: session(), at: at3, end: Date.now(), kind, attack: marks.some((m) => m.startsWith("ataque @")), gaps };
    writeFileSync13(join20(dir, "meta.json"), JSON.stringify(meta), { mode: 384 });
    save2("resumen", text3);
    return text3;
  };
  const alike = (marks) => similar(marks, allCases()).catch((error) => {
    missing.push(`casos parecidos: ${error.message.slice(0, 160)}`);
    return [];
  });
  const border = async (seen2) => {
    const net = network(context2.org, { fresh: true });
    if (!net) return;
    const found = await edge(process.env.OPS_COPILOT_CASE ? net : recordNetwork(net, join20(dir, "operations")), window2, shift(window2, 1), seen2);
    gaps.push(...found.gaps);
    missing.push(...gapLines(found.gaps.filter((g) => !g.alternative && g.why !== "muestreo")).map((l) => `red, ${l}`));
    for (const [title, rows] of found.sections) save2(title.replace(/[^\p{L}]+/gu, "-"), csv(rows, Object.keys(rows[0])));
    return found;
  };
  return { id, dir, source: source2, save: save2, missing, cost, take, finish, alike, border };
}
function aligned({ from, to }, minutes3) {
  const [start, end, step2, edge2] = [Date.parse(from), Date.parse(to), minutes3 * 6e4, 10 * 6e4];
  const cuts = Array.from({ length: Math.ceil((end - start) / step2) + 1 }, (_, i) => (Math.floor(start / step2) + i) * step2).filter((time) => time - start >= edge2 && end - time >= edge2);
  const limits2 = [start, ...cuts, end].map((time) => new Date(time).toISOString());
  return limits2.slice(1).map((limit, i) => ({ from: limits2[i], to: limit }));
}
function slices({ from, to }, minutes3) {
  const [start, end, step2] = [Date.parse(from), Date.parse(to), minutes3 * 6e4];
  return Array.from({ length: Math.ceil((end - start) / step2) }, (_, i) => ({ from: new Date(start + i * step2).toISOString(), to: new Date(Math.min(end, start + (i + 1) * step2)).toISOString() }));
}
var exposed = (org2, team2) => (service2) => {
  const suffix = org2.naming?.workload_suffix ?? "";
  const name2 = suffix && service2.endsWith(suffix) ? service2.slice(0, -suffix.length) : service2;
  const layers = org2.entry_layers ?? [];
  return name2 === org2.security?.auth_workload || team2.services.some((s) => s.name === name2 && layers.includes(s.layer)) || name2.split("-").some((part) => layers.includes(part));
};
var zonesOf = (org2, service2) => org2.modules.network?.config.zones.filter((z) => z.services?.includes(service2)).map((z) => z.name) ?? [];
function borderText(found, zone) {
  if (!found) return [];
  return [
    [`## borde de red`, `estado: ${found.state} (confianza ${found.confidence})`, `motivo: ${found.reason}`, `cruce con los servicios: ${found.link}`, "Lo detenido en el borde no aparece en los servicios: no es una contradicci\xF3n. Un evento no es una petici\xF3n.", ...found.gaps.length ? [`l\xEDmites: ${gapLines(found.gaps).join("; ")}`] : []].join("\n"),
    ...found.events.length ? [`## l\xEDnea de tiempo, borde y servicios
${csv(found.events.map((e) => ({ ...e, time: local(e.time, zone) })), ["time", "source", "kind", "what"])}`] : [],
    ...found.sections.map(([title, rows]) => `## ${title}
${csv(rows, Object.keys(rows[0]))}`)
  ];
}
function activity(rows, from, to, zone) {
  const active = rows.filter((r) => number(r.total) > 0).map((r) => Date.parse(String(r.time))).sort((a, b) => a - b);
  if (!active.length) return [];
  const at3 = (time) => local(new Date(time).toISOString(), zone);
  const margin = 10 * 6e4;
  const pauses = active.slice(1).flatMap((time, i) => time - active[i] > margin ? [`${at3(active[i])} a ${at3(time)}`] : []);
  return [{
    first: at3(active[0]),
    last: at3(active.at(-1)),
    total: rows.reduce((n3, r) => n3 + number(r.total), 0),
    start: active[0] - Date.parse(from) < margin ? "no se vio el inicio: puede haber empezado antes" : "confirmado: no hay actividad previa en el periodo revisado",
    end: Date.parse(to) - active.at(-1) < margin ? Date.now() - Date.parse(to) < margin ? "sigue activo" : "no se vio el final: puede haber seguido" : "se detuvo; la causa no est\xE1 confirmada",
    pauses: pauses.join("; ") || "ninguna",
    reviewed: `${local(from, zone)} a ${local(to, zone)}`
  }];
}
var status = (followed) => followed.filter(([title]) => title.startsWith("actividad real")).flatMap(([title, [seen2]]) => seen2 ? [`estado del ataque${title.slice(title.lastIndexOf(" "))}${seen2.client ? `, cliente ${seen2.client}` : ""}: ${String(seen2.end).toUpperCase()}. Primer request ${seen2.first}, \xFAltimo ${seen2.last}, pausas: ${seen2.pauses}`] : []);
var firstSeen = (followed) => {
  const times2 = followed.filter(([title]) => title.startsWith("actividad real")).flatMap(([, rows]) => rows.map((r) => Date.parse(String(r.first))));
  return times2.length ? new Date(Math.min(...times2)).toISOString() : void 0;
};
async function follow(attack, i, take, window2, attacked2, zone) {
  const [client] = attack.client ? [{ client: attack.client, samples: attack.samples, total: attack.total, base: attack.base, ok: attack.ok, s4xx: attack.s4xx, s5xx: attack.s5xx, ips: attack.ips }] : await take("clients", { services: attacked2 }, window2, `clients-${i + 1}`);
  if (!client) return [[`cliente nuevo en ${attacked2}`, []]];
  const marker = String(client.client);
  const from = new Date(Date.parse(window2.from) - 3 * hour2).toISOString();
  const to = new Date(Math.min(Date.now(), Date.parse(window2.to) + 3 * hour2)).toISOString();
  const spans = await Promise.all([
    take("timeline", { services: attacked2, client: marker }, { from, to: window2.from }, `actividad-antes-${i + 1}`),
    take("timeline", { services: attacked2, client: marker }, { from: window2.from, to }, `actividad-${i + 1}`)
  ]);
  const active = activity(spans.flat(), from, to, zone).map((r) => ({ client: marker, ...r }));
  const range = active.length ? { from: String(active[0].first), to: new Date(Math.min(Date.now(), Date.parse(String(active[0].last)) + 5 * 6e4)).toISOString() } : window2;
  const wider = Date.parse(range.from) - 2 * quarter;
  const around = { from: new Date(wider).toISOString(), to: new Date(Math.min(Date.now(), Date.parse(range.to) + 2 * quarter, wider + 6 * hour2)).toISOString() };
  const [impact, trail, usual] = await Promise.all([
    take("legit-impact", { services: attacked2, client: marker }, around, `legit-impact-${i + 1}`),
    take("trail", { client: marker }, range, `trail-${i + 1}`),
    take("trail", { client: marker }, shift(range, 1), `trail-dia-anterior-${i + 1}`)
  ]);
  const before = (r) => number(usual.find((u) => u.service === r.service && u.method === r.method && u.route === r.route)?.total);
  return [
    [`cliente nuevo en ${attacked2}`, [client]],
    [`actividad real de ese cliente en ${attacked2}`, active],
    ["todo lo que toc\xF3 ese cliente en su actividad real. day_before es lo que hizo ese mismo User-Agent un d\xEDa antes: si ya usaba la ruta, son clientes reales", digest.trail(trail.map((r) => ({ ...r, day_before: before(r) })))],
    ["efecto en el resto de clientes", digest["legit-impact"](impact)]
  ];
}
async function evidence(args) {
  const option = { type: "string" };
  const { values } = parseArgs5({ args, options: { flow: option, services: option, from: option, to: option, id: option, section: option } });
  if (values.id) return show(values.id, values.section);
  const context2 = setting();
  const { org: org2, team: team2, budgets } = context2;
  const flow = values.flow ? team2.flows[values.flow] : void 0;
  if (values.flow && !flow) throw new UserError(`No existe el flujo '${values.flow}'. Flujos: ${Object.keys(team2.flows).join(", ")}`);
  const named2 = [...flow?.hops ?? [], ...flow?.side_deps ?? [], ...values.services?.split(",").map((s) => s.trim()) ?? []].filter(Boolean);
  if (!named2.length) throw new UserError("Indica --flow o --services");
  const window2 = readWindow(values.from, values.to, budgets.max_window);
  const zone = org2.timezone;
  const { id, dir, source: source2, save: save2, missing, cost, take, finish, alike, border } = record(telemetry(org2), context2, window2, values.flow);
  let tell;
  const bordering = border(new Promise((done) => tell = done));
  const middle = (Date.parse(window2.from) + Date.parse(window2.to)) / 2;
  const short = Date.parse(window2.to) - Date.parse(window2.from) <= quarter ? window2 : { from: new Date(middle - quarter / 2).toISOString(), to: new Date(middle + quarter / 2).toISOString() };
  const [judged, found] = await Promise.all([
    assess(source2, window2, budgets.scan_limit_gb, zone).catch((error) => {
      if (!(error instanceof UserError)) throw error;
      missing.push(`triage: ${error.message}`);
      return void 0;
    }),
    take("flow-services", { services: named2[0] }, short)
  ]);
  if (judged) cost.gb += judged.scanned_gb;
  const suffix = org2.naming?.workload_suffix ?? "";
  const plain2 = (name2) => suffix && String(name2).endsWith(suffix) ? String(name2).slice(0, -suffix.length) : String(name2);
  const discovered = found.map((r) => plain2(r.service));
  const services = [.../* @__PURE__ */ new Set([...named2, ...discovered])].slice(0, 30).join(",");
  const names = ["timeline", "health", "outbound", "error-signatures", "failed-endpoints", "exceptions", "events", "resources", "cluster-changes", "deployments"];
  const quiet2 = ["pool-wait", "queues", "runtime", "network", "nodes"];
  const inward = ["routes", "clients"];
  const entry = team2.services.filter((s) => services.split(",").includes(s.name) && org2.entry_layers?.includes(s.layer)).map((s) => s.name).concat(discovered.filter((name2) => name2 === org2.security?.auth_workload)).join(",");
  const before = { from: new Date(Date.parse(window2.from) - 2 * quarter).toISOString(), to: window2.to };
  const [traffic, ...taken] = await Promise.all([
    take("traffic", {}, before),
    ...[...names, ...quiet2].map(async (name2) => [name2, await take(name2, name2 === "nodes" ? {} : { services })]),
    ...inward.map(async (name2) => [name2, entry ? await take(name2, { services: entry }) : []]),
    Promise.all(slices(window2, 60).map((part, i, { length }) => take("probing", {}, part, length > 1 ? `probing-${i + 1}` : "probing"))).then((all) => ["probing", all.flat()])
  ]);
  const measured = new Map(taken);
  save2("probing", csv(measured.get("probing"), Object.keys(operations.probing.columns)));
  const bypass = bypassSignals(measured.get("probing"), exposed(org2, team2)).slice(0, 1);
  const attacks = [...(judged?.report.attacks ?? []).slice(0, 2), ...bypass];
  if (measured.get("queues").some((r) => number(r.base) >= 50 && number(r.total) < number(r.base) * 0.3)) {
    const week = await take("queues", { services }, window2, "queues-7", 7);
    const usual = (r) => number(week.find((w) => w.queue === r.queue && w.role === r.role && w.service === r.service)?.base);
    measured.set("queues", measured.get("queues").map((r) => ({ ...r, base: Math.min(number(r.base), usual(r)) })));
  }
  const providers = Object.fromEntries(await Promise.all(slowProviders(measured.get("outbound")).filter((r) => String(r.destination).includes(".")).slice(0, 3).map(async (r, i) => [`${r.service} ${r.destination}`, await take("outbound-timeline", { services: plain2(r.service), text: String(r.destination) }, before, `outbound-timeline-${i + 1}`)])));
  const started = onsets(measured.get("timeline"));
  const spoken = language(target(named2[0], team2, org2).stack);
  const candidates2 = causes({ ...Object.fromEntries(measured), traffic, dependencies: judged?.report.slow_dependencies ?? [], attacks: judged?.report.attacks ?? [], providers, onset: started[0] && String(started[0].since) }, spoken.failures);
  for (const a of bypass) candidates2.push({ type: "ataque", role: "origen posible", where: `${a.service}, ${a.endpoint}`, evidence: a.reasons.join("; "), discard_if: "la falla empez\xF3 antes o no sigue su volumen: son dos problemas distintos. Tambi\xE9n, si es una prueba de seguridad autorizada" });
  const sections2 = [
    ["qu\xE9 se degrad\xF3 primero", started],
    ...[...names.slice(1), ...inward, "probing"].map((name2) => [name2, digest[name2](measured.get(name2))])
  ];
  const top2 = digest["error-signatures"](measured.get("error-signatures")).slice(0, 3);
  const samples = await Promise.all(top2.map((r, i) => take("log-samples", { services: plain2(r.service), text: fragment(r.signature) }, window2, `log-samples-${i + 1}`)));
  sections2.push(["muestra de cada error", samples.flatMap((rows2) => rows2.slice(0, 1)).map((r) => ({ service: r.service, trace: r.trace, content: String(r.content).slice(0, 700) }))]);
  const fresh = measured.get("error-signatures").filter((r) => r.state === "nueva" && number(r.total) >= 10).slice(0, 5);
  if (fresh.length && source2.supports("affected")) {
    const failing = measured.get("health").filter((r) => number(r.failed) >= 10).map((r) => plain2(r.service)).filter((s) => named2.includes(s));
    const where = [.../* @__PURE__ */ new Set([...fresh.map((r) => plain2(r.service)), ...failing])].join(",");
    try {
      const { result, scanned_gb } = await measure(source2, { org: org2, team: team2, budgets }, "affected", { services: where, text: fresh.map((r) => fragment(r.signature)).join(" || ") }, window2);
      cost.gb += scanned_gb;
      sections2.push(["personas afectadas, m\xEDnimo, por los errores nuevos", tally(segments(cast(result.rows, operations.affected.columns)))]);
    } catch (error) {
      if (!(error instanceof UserError)) throw error;
      missing.push(`affected: ${error.message.slice(0, 160)}`);
    }
  }
  const followed = (await Promise.all(attacks.flatMap(actors).map((attack2, i) => follow(attack2, i, take, window2, plain2(attack2.service), zone)))).flat();
  sections2.push(...followed);
  const [attack] = attacks;
  const rows = (title) => followed.find(([t]) => t.startsWith(title))?.[1][0];
  tell({
    attacks,
    measured: judged !== void 0,
    onset: started[0] && String(started[0].since),
    started: firstSeen(followed),
    client: rows("cliente nuevo") && String(rows("cliente nuevo").client),
    route: attack && !attack.client ? measured.get("routes").find((r) => r.service === attack.service)?.route : void 0,
    zones: attack ? zonesOf(org2, plain2(attack.service)) : [],
    find: attack && source2.supports("log-samples") ? async (ray) => (await take("log-samples", { services: plain2(attack.service), text: ray }, window2, "cruce-ray")).length > 0 : void 0
  });
  const atEdge = await bordering;
  if (atEdge?.cause) candidates2.unshift({ type: "ataque", role: "origen posible", ...atEdge.cause, discard_if: "es una campa\xF1a o un cliente leg\xEDtimo que creci\xF3" });
  else if (attack && org2.modules.network && !atEdge) missing.push("red: el borde no se consult\xF3, porque el m\xF3dulo est\xE1 apagado en este equipo. No prueba nada sobre lo que se bloque\xF3");
  const incident = Boolean(started.length || attacks.length || candidates2.some((c) => c.role === "origen posible"));
  const calm = !incident && judged !== void 0;
  const callers = attacks.length ? [] : slowProviders(measured.get("outbound")).filter((r) => String(r.destination).includes(".")).slice(0, 1).map((r) => plain2(r.service));
  const suspects2 = [.../* @__PURE__ */ new Set([...attacks.map((a) => plain2(a.service)), ...callers, ...started.map((r) => plain2(r.service))])].slice(0, 3).map((service2) => ({
    service: service2,
    version: measured.get("deployments").filter((r) => plain2(r.service) === service2).map((r) => String(r.version)).at(-1),
    samples: samples.flat().filter((r) => plain2(r.service) === service2).map((r) => String(r.content)),
    route: attacks.find((a) => !a.client && plain2(a.service) === service2)?.endpoint
  }));
  if (process.env.OPS_COPILOT_CASE) missing.push("c\xF3digo: no se lee al repetir un caso");
  else if (incident && org2.modules.code && suspects2.length) {
    const { text: text4, missing: unread } = await facts(org2, team2, suspects2);
    missing.push(...unread);
    if (text4) save2("codigo", text4);
  }
  const marks = fingerprint(candidates2, fresh.map((r) => ({ service: plain2(r.service), text: fragment(r.signature) })));
  const past = incident ? await alike(marks) : [];
  const known2 = new Set(team2.services.map((s) => s.name));
  const strangers = discovered.filter((name2) => !known2.has(name2));
  if (strangers.length) sections2.push(["due\xF1o de servicios fuera del equipo", await take("owner", { services: strangers.join(",") })]);
  const drift = { discovered_outside_flow: discovered.filter((name2) => !named2.includes(name2)), hops_without_traffic: found.length ? (flow?.hops ?? []).filter((h) => !discovered.includes(h)) : void 0 };
  const text3 = [
    `evidencia ${id} | ${local(window2.from, zone)} a ${local(window2.to, zone)} | GB: ${cost.gb.toFixed(1)}`,
    `incidente medido: ${incident ? atEdge?.state === "contenido en el borde" ? "s\xED, en el borde. No lleg\xF3 a los servicios" : "s\xED" : edgeOnly(org2) ? "no en el borde. Los servicios no se midieron: este equipo solo tiene red" : judged ? "no. Ning\xFAn servicio se degrad\xF3 y ninguna regla encontr\xF3 una causa en esta ventana" : "no se sabe. El triage fall\xF3: no se puede descartar un ataque"}`,
    ...status(followed),
    ...calm ? [stop] : [],
    `## triage
${judged ? (0, import_yaml6.stringify)(bypass.length ? { ...judged.report, result: judged.report.result === "mixto" ? "mixto" : "ataque", attacks: [...judged.report.attacks, ...bypass] } : judged.report, { lineWidth: 0 }).trimEnd() : "no se pudo medir"}`,
    `## causas candidatas
${candidates2.length ? (0, import_yaml6.stringify)(candidates2, { lineWidth: 0 }).trimEnd() : "ninguna regla encontr\xF3 una causa: busca en los errores y en las trazas"}`,
    ...seen(past),
    ...borderText(atEdge, zone),
    ...sections2.filter(([, rows2]) => rows2.length).map(([title, rows2]) => `## ${title}
${csv(rows2, Object.keys(rows2[0]))}`),
    `## revisado y sin nada an\xF3malo
${sections2.filter(([, rows2]) => !rows2.length).map(([title]) => title).join(", ") || "nada"}`,
    `## deriva
${(0, import_yaml6.stringify)(drift, { lineWidth: 0 }).trimEnd()}`,
    `## no medido
${missing.join("\n") || "nada"}`,
    `Solo aparece lo an\xF3malo. Tabla completa: evidence --id ${id} --section <secci\xF3n>. Secciones: ${sectionsOf(dir)}`,
    ...calm ? [stop] : []
  ].join("\n\n");
  return finish(text3, marks, started[0] && local(String(started[0].since), zone));
}

// src/install.ts
import { createInterface } from "node:readline/promises";

// src/setup.ts
import { execFileSync as execFileSync3 } from "node:child_process";
var windows = process.platform === "win32";
var savedPath = "[Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')";
var system = {
  windows,
  works([command2, ...args]) {
    try {
      execFileSync3(command2, args, { stdio: "ignore", shell: windows, timeout: 6e4 });
      return true;
    } catch {
      return false;
    }
  },
  read([command2, ...args]) {
    try {
      return execFileSync3(command2, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], shell: windows, timeout: 6e4 });
    } catch {
      return "";
    }
  },
  run: ([command2, ...args]) => void execFileSync3(command2, args, { stdio: "inherit", shell: windows }),
  install([command2, ...args]) {
    execFileSync3(command2, args, { stdio: "inherit" });
    if (windows) process.env.PATH = `${execFileSync3("powershell", ["-NoProfile", "-Command", savedPath], { encoding: "utf8" }).trim()};${process.env.PATH}`;
  }
};
function connect(name2, access2, config, { check: check3, skipLogin }, print2, on = system) {
  const installed2 = (command2) => on.works([on.windows ? "where" : "which", command2]);
  const attempt4 = (action2) => {
    try {
      action2();
      return true;
    } catch {
      return false;
    }
  };
  print2(`== ${name2}`);
  const missing = access2.tools.filter((t) => !installed2(t.command));
  for (const tool of missing) {
    const command2 = on.windows ? tool.windows : ["brew", "install", tool.brew];
    if (!installed2(command2[0])) print2(`FALTA ${tool.command}: inst\xE1lalo a mano desde ${tool.url}`);
    else if (check3) print2(`FALTA ${tool.command}: el setup lo instala con: ${command2.join(" ")}`);
    else if (!attempt4(() => on.install(command2))) print2(`ERROR: no se pudo instalar ${tool.command}. Inst\xE1lalo a mano desde ${tool.url}`);
    else if (!installed2(tool.command)) print2(`FALTA ${tool.command}: qued\xF3 instalado, pero esta terminal no lo ve. Rein\xEDciala y repite el setup`);
  }
  if (missing.some((t) => check3 || !installed2(t.command))) return false;
  const login2 = access2.login(config);
  if (!on.works(access2.ready(config))) {
    if (check3 || skipLogin) {
      print2(`FALTA iniciar sesi\xF3n: ${login2.join(" ")}`);
      return false;
    }
    print2("Abriendo el navegador para iniciar sesi\xF3n...");
    if (!attempt4(() => on.run(login2))) {
      print2(`ERROR: fall\xF3 el inicio de sesi\xF3n. Ejecuta: ${login2.join(" ")}`);
      return false;
    }
  }
  if (!check3 && access2.prepare) on.run(access2.prepare(config));
  const ok = on.works(access2.ready(config));
  print2(ok ? "OK: responde" : "ERROR: no responde despu\xE9s de iniciar sesi\xF3n");
  return ok;
}
var drawer = "diagram-design@diagram-design";
function ensureDrawer(check3, print2, on = system, codex2 = inCodex()) {
  const host = codex2 ? "codex" : "claude";
  const install2 = [[host, "plugin", "marketplace", "add", "cathrynlavery/diagram-design"], [host, "plugin", codex2 ? "add" : "install", drawer]];
  const installed2 = () => on.read([host, "plugin", "list", "--json"]).includes(`"${drawer}"`);
  const manual = install2.map((c) => c.join(" ")).join(" y luego ");
  print2("== diagramas");
  if (installed2()) {
    print2("OK: el plugin ya est\xE1 instalado");
    return true;
  }
  if (check3) {
    print2(`FALTA el plugin de diagramas: el setup lo instala con: ${manual}`);
    return false;
  }
  try {
    for (const command2 of install2) on.run(command2);
  } catch {
  }
  const ok = installed2();
  print2(ok ? "OK: plugin instalado. Reinicia la sesi\xF3n para usarlo" : `AVISO: no se pudo instalar el plugin de diagramas. El diagn\xF3stico y el diagrama normal funcionan igual. Para instalarlo a mano: ${manual}`);
  return ok;
}

// src/install.ts
var source = "https://github.com/arturodiaz-labs/ops-copilot-v2.git";
var plugin2 = "ops@ops-copilot";
var hosts = {
  "claude-code": { title: "Claude Code", command: "claude", next: "Reinicia Claude Code", prefix: "/ops:" },
  codex: { title: "Codex", command: "codex", next: "Abre /hooks y aprueba los de ops: hasta entonces no se bloquea la lectura del token ni un modelo no permitido. Despu\xE9s abre una sesi\xF3n nueva", prefix: "$ops:" }
};
async function terminal(question) {
  const reader = createInterface({ input: process.stdin, output: process.stdout, historySize: 0 });
  const cancel = () => process.exit(130);
  reader.once("close", cancel);
  const answer = await reader.question(question);
  reader.off("close", cancel);
  reader.close();
  return answer.trim();
}
function installPlugin(host, ref, print2, on) {
  const { title, command: command2 } = hosts[host];
  print2(`
== ${title}`);
  if (host === "codex") on.works(["codex", "plugin", "remove", plugin2]);
  on.works([command2, "plugin", "marketplace", "remove", "ops-copilot"]);
  try {
    if (host === "claude-code") {
      on.run(["claude", "plugin", "marketplace", "add", `${source}#${ref}`]);
      on.run(["claude", "plugin", "install", plugin2]);
      return true;
    }
    on.run(["codex", "plugin", "marketplace", "add", source, "--ref", ref]);
    return ensureAgents(false, print2, JSON.parse(on.read(["codex", "plugin", "add", plugin2, "--json"])).installedPath);
  } catch {
    print2(`ERROR: no se pudo instalar en ${title}. Repite el instalador`);
    return false;
  }
}
async function install(ref, { ask: ask2, print: print2, addOrg: addOrg2, login: login2, setup: setup2, on = system }) {
  if (!/^\w[\w./-]*$/.test(ref)) throw new UserError("--ref lleva el nombre de una rama");
  const present2 = Object.keys(hosts).filter((h) => on.works([on.windows ? "where" : "which", hosts[h].command]));
  if (!present2.length) throw new UserError("No encontr\xE9 Claude Code ni Codex. Instala uno y repite");
  if (!on.works(["git", "ls-remote", "--exit-code", source, ref])) throw new UserError(`No pude leer la rama '${ref}' de ${source}. Revisa que git est\xE9 instalado y tu conexi\xF3n`);
  const choose = async (title, options2, preset = 0) => {
    print2(`
${title}`);
    options2.forEach(([label], i) => print2(`  ${i + 1}. ${label}`));
    for (; ; ) {
      const answer = await ask2(`Elige [${preset + 1}]: `);
      const picked = options2[answer ? Number(answer) - 1 : preset];
      if (picked) return picked[1];
      print2(`Escribe un n\xFAmero del 1 al ${options2.length}`);
    }
  };
  const attempt4 = async (action2) => {
    try {
      await action2();
      return true;
    } catch (error) {
      print2(`ERROR: ${error.message.split("\n")[0]}`);
      return false;
    }
  };
  const only = (h) => [present2.length > 1 ? `Solo ${hosts[h].title}` : hosts[h].title, [h]];
  const chosen = await choose("\xBFD\xF3nde lo instalo?", [...present2.length > 1 ? [["Claude Code y Codex", present2]] : [], ...present2.map(only)]);
  const models2 = { ...readConfig().agent_models };
  for (const host of chosen) {
    const { alias } = environments[host];
    const current = models2[host];
    const named2 = [.../* @__PURE__ */ new Set([...alias ?? [], ...current ? [current] : []])];
    const picked = await choose(`\xBFQu\xE9 modelo usan los agentes en ${hosts[host].title}?`, [
      [alias ? "El que trae cada agente: uno econ\xF3mico para recolectar y el de la conversaci\xF3n para el resto" : "El de la conversaci\xF3n", ""],
      ...named2.map((m) => [m, m]),
      ...alias ? [] : [["Otro", "?"]]
    ], current ? named2.indexOf(current) + 1 : 0);
    models2[host] = (picked === "?" ? await ask2("Nombre del modelo, como aparece en /model: ") : picked) || void 0;
  }
  let uses2 = await choose("\xBFPara qu\xE9 lo usar\xE1s?", [["Bugs y ataques", "bugs,attacks"], ["Solo bugs", "bugs"], ["Solo ataques", "attacks"], ["Solo red: qu\xE9 pas\xF3 en el borde", "network"]]);
  const join25 = async () => {
    for (; ; ) {
      const { org: org3, orgs } = readConfig();
      const names = Object.keys(orgs);
      const picked = await choose("\xBFCu\xE1l es tu organizaci\xF3n?", [...names.map((n3) => [n3, n3]), ["Otra: tengo la URL de git o la carpeta", "?"], ["Todav\xEDa no tengo", ""]], Math.max(0, names.indexOf(org3 ?? "")));
      if (!picked) return false;
      const joined = await attempt4(async () => {
        if (picked === "?") addOrg2(await ask2("URL o carpeta: "));
        else registerOrg(picked, orgs[picked]);
        loadOrg();
      });
      if (joined) return true;
    }
  };
  const org2 = await join25() ? loadOrg() : void 0;
  if (org2) {
    const teams = teamNames();
    if (teams.length) {
      const team2 = await choose("\xBFCu\xE1l es tu equipo?", teams.map((t) => [t, t]), Math.max(0, teams.indexOf(readConfig().team ?? "")));
      writeConfig({ ...readConfig(), team: team2 });
    }
    const allowed = org2.data_policy?.allowed_models;
    for (const host of chosen) {
      const model = models2[host]?.toLowerCase();
      if (model && allowed && !allowed.some((m) => m.toLowerCase().includes(model))) print2(`AVISO: la organizaci\xF3n no permite '${model}'. Permitidos: ${allowed.join(", ")}. Sus consultas quedar\xE1n bloqueadas`);
    }
    if (org2.modules.network && uses2 !== "network" && await choose("\xBFSumas la red, para ver qu\xE9 se bloque\xF3 en el borde?", [["No", false], ["S\xED", true]])) uses2 += ",network";
  }
  const diagrams2 = await choose("\xBFCada diagn\xF3stico crea un diagrama del problema?", [["S\xED", true], ["No", false]], readConfig().diagrams === "manual" ? 1 : 0);
  print2(`
Voy a instalar ops desde '${ref}' en ${chosen.map((h) => hosts[h].title).join(" y ")}. Reemplaza la versi\xF3n que tengas, incluida la 1.`);
  if (org2) print2("Tambi\xE9n instalo las herramientas de tu organizaci\xF3n que falten, lo que acepta sus licencias, y abro el navegador si hay que iniciar sesi\xF3n.");
  if (!await choose("\xBFContin\xFAo?", [["S\xED", true], ["No", false]])) throw new UserError("No instal\xE9 nada");
  const installed2 = chosen.filter((h) => installPlugin(h, ref, print2, on));
  writeConfig({ ...readConfig(), agent_models: models2, diagrams: diagrams2 ? "auto" : "manual" });
  if (diagrams2) for (const host of installed2) ensureDrawer(false, print2, on, host === "codex");
  let configured2 = true;
  if (org2) {
    print2(`
== organizaci\xF3n ${org2.org}`);
    if (uses2.includes("network") && !readConfig().network?.[org2.org]?.enabled) await attempt4(login2);
    configured2 = await attempt4(() => setup2(uses2));
  }
  if (installed2.length) print2("\nFalta que hagas esto:");
  for (const host of installed2) {
    const { title, next, prefix: prefix2 } = hosts[host];
    const pending = !org2 ? ` Crea tu organizaci\xF3n con ${prefix2}setup.` : readConfig().team ? "" : ` Crea tu equipo con ${prefix2}team-new.`;
    print2(`- ${title}: ${next}.${pending}`);
  }
  return configured2 && installed2.length === chosen.length;
}

// src/live.ts
async function attempt3(what, report, run) {
  try {
    return new Set(await run());
  } catch (error) {
    report.errors.push(`No se pudo comprobar ${what}: ${error.message}`);
  }
}
async function validateLive(org2, team2) {
  const report = { errors: [], warnings: [] };
  const services = team2.services.map((s) => resolveService(s, team2, org2));
  const running = edgeOnly(org2) ? void 0 : await attempt3("la telemetr\xEDa", report, () => telemetry(org2).workloads());
  for (const s of running ? services : []) if (!running.has(s.workload)) report.errors.push(`services.${s.name}: no existe el workload '${s.workload}' en la telemetr\xEDa`);
  if (!org2.modules.code) return report;
  const source2 = code(org2);
  for (const project of new Set(services.map((s) => s.code_project).filter((p) => p !== void 0))) {
    const found = await attempt3(`el proyecto ${project}`, report, () => source2.repos(project));
    for (const s of found ? services : []) if (s.code_project === project && !found.has(s.repo)) report.errors.push(`services.${s.name}: no existe el repo '${s.repo}' en ${project}`);
  }
  return report;
}

// src/migrate.ts
function migrateOrg(v1, org2) {
  return {
    schema_version: 1,
    org: org2,
    timezone: void 0,
    language: "es",
    modules: {
      telemetry: {
        name: "dynatrace",
        config: {
          environment: v1.dt_environment,
          context: v1.dt_context,
          service_pattern: v1.dt_service_pattern,
          owner_tag_prefix: v1.dt_owner_tag_prefix,
          error_filter: v1.log_error_filter,
          warn_filter: v1.log_warn_filter,
          client_ip_field: "request_attribute.Client IP",
          user_agent_field: "http.request.header.user-agent"
        }
      },
      code: { name: "azure-devops", config: { organization: v1.ado_org, tenant: v1.ado_tenant } }
    },
    runtime: { cluster: v1.k8s_cluster, namespace: v1.k8s_namespace, cloud_project: v1.gcp_project },
    naming: { workload_suffix: v1.k8s_workload_suffix, image_version_example: v1.image_version_example, image_version_mapping: v1.image_version_mapping },
    logs: { line_example: v1.log_line_example, notes: v1.log_level_note ? [v1.log_level_note] : void 0 },
    budgets: { default_window: v1.default_window, max_window: v1.max_window, scan_limit_gb: v1.scan_limit_gbytes }
  };
}
function migrateTeam(v1) {
  const { team: team2, description, dt_owner, ado_project, owners, services, flows, external_deps = {}, known_issues } = v1;
  const own = Object.keys(external_deps).filter((name2) => external_deps[name2] === team2);
  const filled = (value) => value === "por-completar" ? void 0 : value;
  return {
    schema_version: 1,
    team: team2,
    description,
    owner_tag: dt_owner,
    code_project: ado_project,
    contacts: { board: filled(owners?.ado_team), channel: filled(owners?.channel) },
    services: [
      ...services.map(({ ado_project: ado_project2, dt_service, k8s_workload, ...rest }) => ({ ...rest, code_project: ado_project2, telemetry_service: dt_service, workload: k8s_workload })),
      ...own.map((name2) => ({ name: name2 }))
    ],
    flows,
    external_deps: Object.fromEntries(Object.entries(external_deps).filter(([name2]) => !own.includes(name2))),
    known_issues
  };
}

// src/network/ask.ts
import { execFileSync as execFileSync4 } from "node:child_process";
import { mkdirSync as mkdirSync14, readFileSync as readFileSync20, existsSync as existsSync19, writeFileSync as writeFileSync15 } from "node:fs";
import { join as join22 } from "node:path";
import { createInterface as createInterface2 } from "node:readline/promises";
import { Writable } from "node:stream";
import { parseArgs as parseArgs7 } from "node:util";

// src/network/learn.ts
var import_yaml8 = __toESM(require_dist(), 1);
import { existsSync as existsSync18, mkdirSync as mkdirSync13, readdirSync as readdirSync15, readFileSync as readFileSync19, rmSync as rmSync6, writeFileSync as writeFileSync14 } from "node:fs";
import { join as join21 } from "node:path";

// src/review.ts
var import_yaml7 = __toESM(require_dist(), 1);
import { userInfo as userInfo2 } from "node:os";
import { parseArgs as parseArgs6 } from "node:util";
var verdicts = ["aprobado", "corregido", "rechazado"];
function reviewer(team2) {
  const setting2 = (key) => {
    try {
      return git(orgDir(), "config", key);
    } catch {
      return "";
    }
  };
  const [name2, email] = [setting2("user.name") || userInfo2().username, setting2("user.email")];
  const approvers = team2 && teamNames().includes(team2) ? loadTeam(team2).approvers : void 0;
  if (approvers && !approvers.some((a) => [name2, email].map((v) => v.toLowerCase()).includes(a.toLowerCase()))) throw new UserError(`'${name2}' no est\xE1 en approvers del equipo '${team2}'. Aprueban: ${approvers.join(", ")}`);
  return name2;
}
var proposal = (c) => c.proposed ?? { type: c.type, origin: c.origin, root_cause: c.root_cause };
function review2(args) {
  const option = { type: "string" };
  const { values, positionals: positionals2 } = parseArgs6({ args, allowPositionals: true, options: { verdict: option, type: option, origin: option, cause: option, worked: option, note: option } });
  const c = readCase(positionals2[0]);
  const { verdict: verdict2, type, origin, cause, worked, note: note3 } = values;
  if (!verdict2 || !verdicts.includes(verdict2)) throw new UserError(`--verdict lleva ${verdicts.join(", ")}`);
  if (!c.status) throw new UserError(`'${c.id}' no es un diagn\xF3stico por revisar`);
  if (c.closed && verdict2 !== "rechazado") throw new UserError("Ese caso est\xE1 cerrado con su post-mortem. Corrige el post-mortem y c\xE1rgalo de nuevo");
  if (verdict2 === "corregido" && !cause) throw new UserError("Para corregir indica --cause con la causa real, y --origin o --type si tambi\xE9n cambian");
  if (verdict2 === "rechazado" && !note3) throw new UserError("Para rechazar indica --note con el motivo");
  if (verdict2 !== "corregido" && (type || origin || cause)) throw new UserError("--type, --origin y --cause solo van con --verdict corregido");
  if (type && !["bug", "incidente", "ataque"].includes(type)) throw new UserError("--type lleva bug, incidente o ataque");
  const real = Object.fromEntries(Object.entries({ type, origin, root_cause: cause, worked }).filter(([, v]) => v).map(([k, v]) => [k, mask(v)]));
  writeCase({ ...c, ...real, status: verdict2, ...verdict2 === "corregido" ? { proposed: proposal(c) } : {}, reviews: [...c.reviews ?? [], { verdict: verdict2, by: reviewer(c.team), at: (/* @__PURE__ */ new Date()).toISOString(), ...note3 ? { note: mask(note3) } : {} }] });
  return [`caso ${c.id}: ${verdict2}`, verdict2 === "rechazado" ? "su causa no se usar\xE1. En un incidente parecido se avisar\xE1 que no era esa" : "se usar\xE1 como hip\xF3tesis en incidentes parecidos", publishCase(c.id)].join("\n");
}
function listCases(args) {
  const { values } = parseArgs6({ args, options: { pending: { type: "boolean", default: false } } });
  const cases2 = allCases().filter((c) => c.status);
  const shown = cases2.filter((c) => !values.pending || c.status === "propuesto" || !c.closed);
  const judged = cases2.map((c) => c.diagnosis_was).filter((d) => d && d !== "sin-diagnostico");
  const count = (value) => judged.filter((d) => d === value).length;
  return [
    ...shown.map((c) => [c.id, c.status, c.closed ? "con post-mortem" : "sin post-mortem", c.type, c.title ?? c.root_cause?.slice(0, 80)].join(" | ")),
    ...shown.length ? [] : ["No hay casos"],
    ...judged.length ? [`precisi\xF3n seg\xFAn los post-mortem: ${count("correcto")} correctos, ${count("parcial")} parciales y ${count("incorrecto")} incorrectos`] : []
  ].join("\n");
}
var showCase = (id) => (0, import_yaml7.stringify)(readCase(id), { lineWidth: 0 }).trimEnd();

// src/network/learn.ts
var candidatesFile = "consultas.yaml";
var most = 30;
var folder = () => join21(orgDir(), "network");
var fileOf2 = (id) => join21(folder(), `${slug(id, "la consulta")}.yaml`);
var read = (file3) => existsSync18(file3) ? (0, import_yaml8.parse)(readFileSync19(file3, "utf8")) : [];
var shape2 = (q) => JSON.stringify([q.dataset, Object.values(q.select).sort(), [...q.filters ?? []].sort()]);
var sensitive = [
  [/\b\d{1,3}(\.\d{1,3}){2}\.(\d{1,3}|x)\b|\b(?:[0-9a-f]{1,4}:){3,}[0-9a-f:]*/i, "una IP"],
  [/\b(?!example\.(?:com|org|net)\b)(?:[a-z0-9-]+\.)+(?:com|net|org|pe|io|app|dev|co|cloud|example)\b/i, "un dominio"],
  [/\b[0-9a-f]{16,}\b/i, "un identificador"],
  [/@/, "un correo"],
  [/\*{3}|\[(token|oculto|otp)\]/, "un dato enmascarado"]
];
function clean(text3, what) {
  const masked = mask(text3);
  const found = sensitive.find(([pattern]) => pattern.test(text3) || pattern.test(masked));
  if (found) throw new UserError(`${what} trae ${found[1]}. Escr\xEDbelo de forma general, sin datos de nadie`);
  return text3.trim();
}
function propose(evidence2, name2, { purpose, dataset, select, where }, rows, failure) {
  const file3 = join21(evidenceDir(evidence2), candidatesFile);
  const next = { id: slug(name2, "el nombre de la consulta"), purpose: mask(purpose), dataset, select, filters: Object.keys(where), rows, worked: !failure, ...failure ? { note: mask(failure).slice(0, 200) } : {} };
  writeFileSync14(file3, (0, import_yaml8.stringify)([...read(file3).filter((c) => c.id !== next.id), next], { lineWidth: 0 }), { mode: 384 });
}
function learned() {
  return existsSync18(folder()) ? readdirSync15(folder()).filter((f) => f.endsWith(".yaml")).sort().map((f) => (0, import_yaml8.parse)(readFileSync19(join21(folder(), f), "utf8"))) : [];
}
function getLearned(id) {
  const found = learned().find((q) => q.id === id);
  if (!found) throw new UserError(`No hay una consulta aprendida '${id ?? ""}'. M\xEDralas con network learned`);
  return found;
}
var save = (q) => {
  const errors = check("network-query", q);
  if (errors.length) throw new UserError(`La consulta no cumple el formato:
${errors.map((e) => `- ${e}`).join("\n")}`);
  mkdirSync13(folder(), { recursive: true });
  writeFileSync14(fileOf2(q.id), (0, import_yaml8.stringify)(q, { lineWidth: 0 }));
};
function candidates(id) {
  const all = read(join21(caseDir2(readCase(id).id), candidatesFile));
  return all.length ? (0, import_yaml8.stringify)(all, { lineWidth: 0 }).trimEnd() : "Ese caso no tiene consultas nuevas";
}
function learn(id, query, interpretation, limits2 = "sin l\xEDmites anotados") {
  const c = readCase(id);
  if (!["aprobado", "corregido"].includes(c.status ?? "")) throw new UserError(`El caso est\xE1 '${c.status ?? "sin revisar"}'. Primero una persona aprueba o corrige el diagn\xF3stico con case review`);
  const found = read(join21(caseDir2(c.id), candidatesFile)).find((q) => q.id === query);
  if (!found) throw new UserError(`Ese caso no tiene la consulta '${query ?? ""}'. M\xEDralas con network candidates ${c.id}`);
  if (!found.worked) throw new UserError(`Esa consulta no funcion\xF3: ${found.note}. Queda en el caso como referencia`);
  if (!interpretation) throw new UserError("Indica --interpretation con c\xF3mo se lee su resultado");
  const by = reviewer(c.team);
  const same3 = learned().find((q) => shape2(q) === shape2(found));
  if (!same3 && existsSync18(fileOf2(found.id))) throw new UserError(`Ya existe otra consulta con el nombre '${found.id}'`);
  if (!same3 && learned().length >= most) throw new UserError(`Ya hay ${most} consultas aprendidas. Retira o une alguna antes con network forget, para no encarecer cada diagn\xF3stico`);
  const next = {
    schema_version: 1,
    id: same3?.id ?? found.id,
    purpose: same3?.purpose ?? clean(found.purpose, "El prop\xF3sito"),
    dataset: found.dataset,
    select: found.select,
    filters: found.filters,
    interpretation: clean(interpretation, "La interpretaci\xF3n"),
    limits: clean(limits2, "El l\xEDmite"),
    approved_by: by,
    approved_at: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
    cases: [.../* @__PURE__ */ new Set([...same3?.cases ?? [], c.id])]
  };
  save(next);
  return `${same3 ? `Ya exist\xEDa una igual: se actualiz\xF3 '${same3.id}'` : `Consulta aprendida: ${next.id}`}
${publish(orgDir(), ["network"], `consulta de red ${next.id}`)}`;
}
function flag(id, reason) {
  save({ ...getLearned(id), review: `${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}: ${mask(reason).slice(0, 200)}` });
}
function forget(id) {
  const found = getLearned(id);
  rmSync6(fileOf2(found.id));
  return `Consulta retirada: ${found.id}
${publish(orgDir(), ["network"], `retira la consulta de red ${found.id}`)}`;
}

// src/network/ask.ts
var tokenUrl = `https://dash.cloudflare.com/profile/api-tokens?permissionGroupKeys=${encodeURIComponent(JSON.stringify([{ key: "account_analytics", type: "read" }]))}&accountId=${encodeURIComponent("*")}&zoneId=all&name=ops-copilot`;
var params2 = ["host", "route", "ip", "client", "action", "ray", "by"];
var stateFile = (org2) => join22(home, "network", `${org2}.json`);
var readState = (org2) => existsSync19(stateFile(org2)) ? JSON.parse(readFileSync20(stateFile(org2), "utf8")) : {};
function configured() {
  const org2 = loadOrg();
  if (!org2.modules.network) throw new UserError("La organizaci\xF3n no tiene m\xF3dulo de red. Agrega modules.network en org.yaml con sus zonas, o sigue sin \xE9l");
  return org2;
}
var setNetwork = (org2, value) => {
  const config = readConfig();
  writeConfig({ ...config, network: { ...config.network, [org2]: value } });
};
function expiry(org2, now2 = Date.now()) {
  const date = readConfig().network?.[org2]?.expires;
  if (!date) return;
  const days = Math.ceil((Date.parse(date) - now2) / 864e5);
  if (days < 0) return `el token de red venci\xF3 el ${date}: renu\xE9valo con network login`;
  if (days <= 14) return `el token de red vence el ${date}: renu\xE9valo con network login`;
}
var probe = (org2, token) => cloudflare(org2.modules.network.config, { token: () => token, dir: join22(home, "cache", `${org2.org}-red`) });
async function hidden(question) {
  if (!process.stdin.isTTY) throw new UserError("El token se escribe en tu terminal, nunca en el chat. Abre una terminal, ejecuta t\xFA este mismo comando y pega el token ah\xED");
  process.stdout.write(question);
  const ask2 = createInterface2({ input: process.stdin, output: new Writable({ write: (_chunk, _encoding, done) => done() }), terminal: true, historySize: 0 });
  try {
    return (await ask2.question("")).trim();
  } finally {
    ask2.close();
    process.stdout.write("\n");
  }
}
async function visible(question) {
  const ask2 = createInterface2({ input: process.stdin, output: process.stdout, historySize: 0 });
  try {
    return (await ask2.question(question)).trim();
  } finally {
    ask2.close();
  }
}
var guide = `Crea un token de solo lectura en Cloudflare:
1. Tipo: token personalizado.
2. Permiso: Account > Account Analytics > Read. No hace falta ning\xFAn permiso de edici\xF3n.
3. Zonas: el enlace propone todas. C\xE1mbialo a solo las zonas que vas a consultar.
4. Vencimiento: ponle fecha. Si puedes, limita tambi\xE9n las IP desde donde se usa.
5. Copia el token: solo se muestra una vez.`;
function browse(url) {
  const [command2, ...args] = process.platform === "darwin" ? ["open", url] : process.platform === "win32" ? ["rundll32", "url.dll,FileProtocolHandler", url] : ["xdg-open", url];
  try {
    execFileSync4(command2, args, { stdio: "ignore", timeout: 1e4 });
  } catch {
  }
}
async function login(print2) {
  const org2 = configured();
  if (!process.stdin.isTTY) await hidden("");
  if (process.env[variable]) throw new UserError(`La variable ${variable} est\xE1 definida y tiene prioridad. Qu\xEDtala para usar el llavero`);
  const store = vault();
  if (!store) throw new UserError(`Este sistema no tiene un llavero compatible. Define la variable ${variable} y ejecuta network on. No se guarda en texto plano`);
  if (store.get(org2.org)) {
    const choice = await visible("Ya hay un token guardado. \xBFQu\xE9 hago? [probar / reemplazar / eliminar]: ");
    if (/^p/i.test(choice)) return void await status2(print2);
    if (/^e/i.test(choice)) return logout(print2);
    if (!/^r/i.test(choice)) throw new UserError("No cambi\xE9 nada");
  }
  print2(guide);
  print2(`
Se abre el navegador. Si no abre, usa este enlace:
${tokenUrl}
`);
  browse(tokenUrl);
  const token = await hidden("Pega el token y presiona Enter (no se ve al escribir): ");
  if (!token) throw new UserError("No escribiste ning\xFAn token. No cambi\xE9 nada");
  const zones = await probe(org2, token).verify();
  for (const z of zones) print2(`${z.ok ? "OK" : "FALLA"} ${z.zone}: ${z.detail}`);
  if (!zones.some((z) => z.ok)) throw new UserError("El token no se guard\xF3, porque no respondi\xF3 ninguna zona. Corr\xEDgelo y repite el comando, o sigue sin el m\xF3dulo de red");
  const expires = await visible("Fecha de vencimiento del token, como AAAA-MM-DD. Enter si no tiene: ");
  if (expires && Number.isNaN(Date.parse(expires))) print2("Fecha no v\xE1lida: no la guard\xE9, y no podr\xE9 avisarte antes de que venza");
  print2(`Token guardado en: ${saveToken(org2.org, token, store)}`);
  setNetwork(org2.org, { enabled: true, expires: expires && !Number.isNaN(Date.parse(expires)) ? expires : void 0 });
  print2("M\xF3dulo de red activado en este equipo. Ejecuta network check para comprobar cada consulta");
}
function logout(print2) {
  const { org: org2 } = configured();
  const removed = vault()?.remove(org2) ?? false;
  setNetwork(org2, { enabled: false });
  print2(`${removed ? "Token eliminado del llavero" : "No hab\xEDa un token en el llavero"}. M\xF3dulo de red apagado. Recuerda revocarlo en Cloudflare: https://dash.cloudflare.com/profile/api-tokens`);
}
async function status2(print2) {
  const org2 = configured();
  const found = currentToken(org2.org);
  const enabled = readConfig().network?.[org2.org]?.enabled ?? false;
  print2(`== red: ${org2.modules.network.name}, ${enabled ? "activado" : "apagado"} en este equipo`);
  if (!found) {
    print2(`FALTA el token. En tu terminal ejecuta: node "${process.argv[1]}" network login`);
    return false;
  }
  const warning = expiry(org2.org);
  if (warning) print2(`AVISO: ${warning}`);
  const source2 = probe(org2, found.token);
  const zones = await source2.verify();
  for (const z of zones) print2(`${z.ok ? "OK" : "FALLA"} ${z.zone}: ${z.detail}`);
  const { rows, gaps } = await source2.capabilities();
  if (rows.length) print2(csv(rows, ["zone", "dataset", "enabled", "days", "hours", "page"]));
  for (const r of rows.filter((r2) => !r2.enabled)) print2(`LIMITADO en ${r.zone}: sin ${r.dataset}. Los eventos de seguridad se ver\xE1n como una muestra, sin su volumen`);
  for (const g of gapLines(gaps)) print2(`AVISO ${g}`);
  return enabled && zones.some((z) => z.ok);
}
async function check2(print2) {
  const org2 = configured();
  const found = currentToken(org2.org);
  if (!found) throw new UserError("No hay token. Ejecuta network login en tu terminal");
  const to = new Date(Math.floor(Date.now() / 3e5) * 3e5 - 9e5);
  const window2 = { from: new Date(to.getTime() - 9e5).toISOString(), to: to.toISOString() };
  const state = {};
  const lines2 = [];
  for (const [i, zone] of org2.modules.network.config.zones.entries()) {
    const source2 = cloudflare({ zones: [{ ...zone, name: `zona-${i + 1}` }] }, { token: () => found.token, dir: join22(home, "cache", `${org2.org}-red-comprobar`) });
    for (const operation of Object.keys(networkOperations)) {
      for (const extra of operation === "top" ? ["ip", "asn", "country", "host", "route", "client"].map((by) => ({ by })) : operation === "ray" ? [{ ray: "0000000000000000" }] : [{}]) {
        const { rows, gaps } = await source2.run(operation, { ...window2, base: shift(window2, 1), ...extra });
        const name2 = "by" in extra ? `${operation} por ${extra.by}` : operation;
        const failed = gaps.filter((g) => g.what === `${operation} en zona-${i + 1}` && !g.alternative && g.why !== "muestreo");
        const detail = gaps.map((g) => `${g.why}: ${g.detail}`).join("; ");
        lines2.push(`${failed.length ? "FALLA" : "OK"} zona-${i + 1} ${name2}: ${rows.length} filas${detail ? `. ${detail}` : ""}`);
        state[name2] = { ok: !failed.length && (state[name2]?.ok ?? true), at: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10), detail: failed[0]?.detail };
      }
    }
  }
  mkdirSync14(join22(home, "network"), { recursive: true, mode: 448 });
  writeFileSync15(stateFile(org2.org), JSON.stringify(state, null, 1), { mode: 384 });
  print2("Reporte para compartir. No trae el token, IP, dominios ni nombres de zona.");
  for (const line2 of lines2) print2(line2);
}
function help2(org2) {
  const state = readState(org2.org);
  const mark = (name2) => {
    const own = Object.entries(state).filter(([key]) => key === name2 || key.startsWith(`${name2} por `));
    if (!own.length) return "sin validar";
    return own.every(([, s]) => s.ok) ? `validada el ${own[0][1].at}` : `con fallas el ${own[0][1].at}`;
  };
  return [
    "Todas llevan --from y --to en ISO-8601 con zona horaria. --days elige la l\xEDnea base: 1 o 7 d\xEDas antes. --zone limita a una zona.",
    ...Object.entries(networkOperations).map(([name2, o]) => `${name2} ${[..."needs" in o ? o.needs.map((p) => `--${p}`) : [], ..."accepts" in o ? o.accepts.map((p) => `[--${p}]`) : []].join(" ")}: ${o.about} C\xF3mo leerla: ${o.read} L\xEDmite: ${o.limits} Estado: ${mark(name2)}.`)
  ].join("\n");
}
async function askNetwork(args, print2) {
  const option = { type: "string" };
  const { values, positionals: [verb = "status", subject] } = parseArgs7({ args, allowPositionals: true, options: { from: option, to: option, host: option, route: option, ip: option, client: option, action: option, ray: option, by: option, days: { type: "string", default: "1" }, services: option, zone: option, extra: { type: "boolean", default: false }, text: option, name: option, purpose: option, dataset: option, select: option, where: { type: "string", multiple: true, default: [] }, limit: { type: "string", default: "50" }, evidence: option, query: option, interpretation: option, limits: option } });
  switch (verb) {
    case "status":
      return void (process.exitCode = await status2(print2) ? 0 : 1);
    case "login":
      return login(print2);
    case "logout":
      return logout(print2);
    case "check":
      return check2(print2);
    case "list":
      return print2(help2(loadOrg()));
    case "candidates":
      return print2(candidates(subject));
    case "learn":
      return print2(learn(subject, values.query, values.interpretation, values.limits));
    case "forget":
      return print2(forget(subject));
    case "learned": {
      const all = learned();
      return print2(all.length ? all.map((q) => `${q.id}: ${q.purpose} C\xF3mo leerla: ${q.interpretation} L\xEDmite: ${q.limits}${q.filters?.length ? ` Filtros: ${q.filters.join(", ")}.` : ""}${q.review ? ` NECESITA REVISI\xD3N: ${q.review}` : ""}`).join("\n") : "No hay consultas aprendidas");
    }
    case "on": {
      const { org: org3 } = configured();
      if (!currentToken(org3)) throw new UserError("Falta el token. Ejecuta network login en tu terminal");
      setNetwork(org3, { ...readConfig().network?.[org3], enabled: true });
      return print2("M\xF3dulo de red activado en este equipo");
    }
    case "off": {
      const { org: org3 } = configured();
      setNetwork(org3, { ...readConfig().network?.[org3], enabled: false });
      return print2("M\xF3dulo de red apagado. El token sigue en el llavero: b\xF3rralo con network logout y rev\xF3calo en Cloudflare si ya no lo usas");
    }
  }
  const spec = networkOperations[verb];
  const free2 = ["schema", "explore", "use"].includes(verb);
  if (!spec && !free2) throw new UserError(`No existe '${verb}'. Usa network list, learned, schema, explore, status, login, check, on, off o logout`);
  const org2 = loadOrg();
  const source2 = network(org2, { extra: values.extra });
  if (!source2) throw new UserError("El m\xF3dulo de red est\xE1 apagado en este equipo. Declara que el borde no se consult\xF3: eso no significa que no hubo ataque");
  if (verb === "schema") {
    if (!values.text) throw new UserError("Indica --text con una palabra del dato que buscas");
    return print2(await source2.schema(values.text));
  }
  const pairs = (list3, what) => Object.fromEntries(list3.filter(Boolean).map((item) => {
    const [, name2, value] = /^\s*(\w+)=(.+)$/.exec(item) ?? [];
    if (!name2) throw new UserError(`${what} va como nombre=valor`);
    return [name2, value.trim()];
  }));
  if (free2) {
    const known2 = verb === "use" ? getLearned(subject) : void 0;
    if (!known2 && !(values.name && values.purpose && values.dataset && values.select && values.evidence)) throw new UserError("explore lleva --evidence <id> --name <nombre> --purpose <qu\xE9 falta saber y por qu\xE9> --dataset <dato> --select nombre=campo,... [--where campo=valor] --from --to");
    const window3 = readWindow(values.from, values.to);
    const plan = { purpose: known2?.purpose ?? values.purpose, dataset: known2?.dataset ?? values.dataset, select: known2?.select ?? pairs(values.select.split(","), "--select"), where: pairs(values.where, "--where"), limit: Math.max(1, Math.min(100, Number(values.limit) || 50)), zone: values.zone };
    if (!known2) evidenceDir(values.evidence);
    try {
      const { rows: rows2, gaps: gaps2 } = await source2.explore(plan, window3, known2 ? "consulta" : "exploraci\xF3n");
      if (!known2) propose(values.evidence, values.name, plan, rows2.length, rows2.length ? void 0 : gaps2[0]?.detail ?? "no devolvi\xF3 filas");
      print2(`${known2 ? `consulta aprendida ${known2.id}. C\xF3mo leerla: ${known2.interpretation}` : "CONSULTA EXPLORATORIA, sin validar: dilo en el diagn\xF3stico"}
${csv(rows2, ["zone", ...Object.keys(plan.select)])}${gaps2.length ? `
no medido o con l\xEDmites:
${gapLines(gaps2).join("\n")}` : ""}`);
    } catch (error) {
      if (!(error instanceof NetworkError)) throw error;
      if (known2 && error.why === "cambio de esquema") flag(known2.id, error.message);
      if (!known2 && error.why !== "presupuesto") propose(values.evidence, values.name, plan, 0, error.message);
      throw error;
    }
    return;
  }
  const missing = spec.needs?.filter((p) => !values[p]);
  if (missing?.length) throw new UserError(`Falta ${missing.map((p) => `--${p}`).join(", ")}`);
  const extra = params2.filter((p) => values[p] && !spec.needs?.includes(p) && !spec.accepts?.includes(p));
  if (extra.length) throw new UserError(`${verb} no usa ${extra.map((p) => `--${p}`).join(", ")}`);
  if (!/^[1-9]\d?$/.test(values.days)) throw new UserError("--days debe ser un n\xFAmero de d\xEDas");
  const window2 = readWindow(values.from, values.to, org2.budgets.max_window);
  const query = { ...window2, ...Object.fromEntries(params2.map((p) => [p, values[p]]).filter(([, v]) => v)), base: spec.compares ? shift(window2, Number(values.days)) : void 0, services: values.services?.split(","), zone: values.zone };
  const { rows, gaps, cached: cached2 } = await source2.run(verb, query);
  const zone = org2.timezone;
  const shown = rows.map((r) => ({ ...r, ...r.time ? { time: local(String(r.time), zone) } : {} }));
  print2(`ventana: ${local(window2.from, zone)} a ${local(window2.to, zone)} | filas: ${shown.length}${cached2 ? " | de cach\xE9" : ""}`);
  print2(csv(shown, Object.keys(spec.columns)));
  if (gaps.length) print2(`no medido o con l\xEDmites:
${gapLines(gaps).join("\n")}`);
}

// src/inspect.ts
import { parseArgs as parseArgs8 } from "node:util";
var codeUsage = `Todas llevan --service, que ya resuelve proyecto y repo. --at <commit> lee esa versi\xF3n; sin \xE9l, la rama por defecto.
version --version <versi\xF3n desplegada>: build, commit y rama de esa versi\xF3n.
changes --version <versi\xF3n desplegada>: cambios que entraron en ese build.
commits --from --to: cambios del repo en ese periodo.
read --path <ruta o final de la ruta> [--at] [--lines 80-160]: archivo con n\xFAmeros de l\xEDnea.
config [--at]: archivos de configuraci\xF3n productiva, seg\xFAn el lenguaje.
files [--text parte de la ruta] [--at]: rutas del repo.
search --text <texto>: archivos que lo contienen. Con --project en vez de --service busca en todo el proyecto.
language: c\xF3mo leer los errores de ese lenguaje.
repos --project <proyecto>: repos del proyecto.`;
var numbered = (content, lines2) => {
  const all = maskSecrets(content).split("\n");
  const [from, to] = lines2 ? lines2.split("-").map(Number) : [1, Math.min(all.length, 400)];
  if (!(from >= 1 && to >= from)) throw new UserError("--lines va como 80-160");
  return `l\xEDneas ${from} a ${Math.min(to, all.length)} de ${all.length}
${all.slice(from - 1, to).map((l, i) => `${from + i}	${l}`).join("\n")}`;
};
async function inspect(args) {
  const option = { type: "string" };
  const { values, positionals: [action2] } = parseArgs8({
    args,
    allowPositionals: true,
    options: { service: option, project: option, version: option, path: option, at: option, lines: option, text: option, from: option, to: option }
  });
  if (!action2 || action2 === "list") return codeUsage;
  const need = (name2) => values[name2] ?? (() => {
    throw new UserError(`Falta --${name2}`);
  })();
  const { org: org2, team: team2 } = setting();
  if (values.at && values.at.length < 40) throw new UserError("--at lleva el commit completo, como lo entregan version, commits y evidence");
  const source2 = action2 === "language" ? void 0 : code(org2);
  if (action2 === "repos") return (await source2.repos(need("project"))).join("\n");
  if (action2 === "search" && values.project) return csv(await source2.search(values.project, void 0, need("text")), ["repo", "path"]);
  const { repo, code_project: project, stack } = target(need("service"), team2, org2);
  const spoken = language(stack);
  if (action2 === "language") return `m\xF3dulo ${spoken.name}, confianza ${spoken.confidence}
errores que delatan un ataque:
${Object.entries(spoken.injection).map(([error, means]) => `${error}: ${means}`).join("\n")}`;
  if (!project) throw new UserError(`No se conoce el proyecto de c\xF3digo de '${values.service}'. Falta code_project en el manifiesto`);
  const resolvePath = async (path) => {
    const files = await source2.files(project, repo, values.at);
    const found = files.filter((f) => f === path || f.endsWith(`/${path}`));
    if (found.length === 1) return found[0];
    throw new UserError(found.length ? `Hay varios archivos: ${found.join(", ")}` : `No existe ${path} en ${repo}. B\xFAscalo con search`);
  };
  const history2 = (rows) => csv(rows.map((r) => ({ ...r, date: local(r.date, org2.timezone) })), ["commit", "author", "date", "message"]);
  switch (action2) {
    case "version": {
      const { build, commit, branch, finished } = await source2.version(project, need("version"));
      return `proyecto: ${project}
repo: ${repo}
build: ${build}
commit: ${commit}
rama o tag: ${branch}
termin\xF3: ${finished ? local(finished, org2.timezone) : "desconocido"}`;
    }
    case "changes":
      return history2(await source2.changes(project, need("version")));
    case "commits":
      return history2(await source2.commits(project, repo, readWindow(values.from, values.to)));
    case "read": {
      const path = await resolvePath(need("path"));
      return `${repo}/${path}@${values.at ?? "rama por defecto"}, ${numbered(await source2.read(project, repo, path, values.at), values.lines)}`;
    }
    case "files":
      return (await source2.files(project, repo, values.at)).filter((f) => !values.text || f.toLowerCase().includes(values.text.toLowerCase())).slice(0, 300).join("\n");
    case "config": {
      const paths = (await source2.files(project, repo, values.at)).filter((f) => spoken.config.test(f)).slice(0, 5);
      if (!paths.length) return `No hay archivos de configuraci\xF3n conocidos para ${spoken.name}. B\xFAscalos con files`;
      return (await Promise.all(paths.map(async (p) => `${repo}/${p}, ${numbered(await source2.read(project, repo, p, values.at))}`))).join("\n\n");
    }
    case "search":
      return csv(await source2.search(project, repo, need("text")), ["repo", "path"]);
    default:
      throw new UserError(`No existe la operaci\xF3n '${action2}'.
${codeUsage}`);
  }
}

// src/patterns.ts
import { readFileSync as readFileSync21 } from "node:fs";
var file = new URL(import.meta.url.endsWith("/bin/cli.mjs") ? "../skills/flow-diagnosis/references/attack-patterns.md" : "../../plugins/ops/skills/flow-diagnosis/references/attack-patterns.md", import.meta.url);
var fold = (text3) => text3.normalize("NFD").replace(new RegExp("\\p{M}", "gu"), "").toLowerCase();
function patterns(names) {
  const sections2 = readFileSync21(file, "utf8").split(/^## /m).slice(1);
  const index = sections2.find((s) => s.startsWith("\xCDndice por se\xF1al"));
  const wanted = names.join(" ").split(",").map((n3) => fold(n3.trim())).filter(Boolean);
  if (!wanted.length) return `## ${index.trimEnd()}

Ficha de cada uno: patterns "<patr\xF3n>, <patr\xF3n>"`;
  const found = sections2.filter((s) => s !== index).flatMap((section) => {
    const lines2 = section.split("\n");
    const header = lines2.findIndex((l) => l.startsWith("|"));
    const rows = lines2.slice(header + 2).filter((l) => l.startsWith("|") && wanted.some((w) => fold(l.split("|")[1]).includes(w)));
    return header < 0 || !rows.length ? [] : [[`## ${lines2[0]}`, ...lines2.slice(header, header + 2), ...rows].join("\n")];
  });
  const chains = sections2.find((s) => s.startsWith("Cadenas"))?.split("\n").filter((l) => wanted.some((w) => fold(l).includes(w))) ?? [];
  if (!found.length) return `Ning\xFAn patr\xF3n tiene ese nombre. Elige del \xEDndice.

${patterns([])}`;
  return [...found, ...chains.length ? [`## Cadenas
${chains.join("\n")}`] : []].join("\n\n");
}

// src/postmortem.ts
var import_yaml9 = __toESM(require_dist(), 1);
import { existsSync as existsSync20, mkdirSync as mkdirSync15, readFileSync as readFileSync22, writeFileSync as writeFileSync16 } from "node:fs";
import { join as join23 } from "node:path";
import { parseArgs as parseArgs9 } from "node:util";
var fields = Object.entries(postmortemSchema.properties);
var options = Object.fromEntries(fields.flatMap(([key, { enum: values }]) => values ? [[key, values]] : []));
var required = postmortemSchema.required;
var recommended = fields.filter(([, f]) => f["x-recommended"]).map(([key]) => key);
var times = ["started_at", "detected_at", "resolved_at"];
var { all: sections, required: needed } = postmortemSchema["x-sections"];
var empty = (value) => value === void 0 || value === null || value === "" || Array.isArray(value) && !value.length;
var file2 = (id) => join23(caseDir2(id), "postmortem.md");
var same = (a = "", b = "") => a.trim().toLowerCase() === b.trim().toLowerCase();
function template(id, c) {
  const row = (key, value, note3) => `${key}:${empty(value) ? "" : ` ${typeof value === "string" ? JSON.stringify(value) : value}`}${note3 ? `  # ${note3}` : ""}`;
  const pick2 = (key, proposed) => `${options[key].join(" | ")}${proposed ? `. Propuesto: ${proposed}` : ""}`;
  const guess = c && proposal(c);
  const hints = {
    "Qu\xE9 pas\xF3": c?.title && `Seg\xFAn el diagn\xF3stico: ${c.title}`,
    "Causa ra\xEDz": guess?.root_cause && `Causa propuesta, sin confirmar: ${guess.root_cause}`,
    "Soluci\xF3n aplicada": c?.worked && `Anotado en la revisi\xF3n: ${c.worked}`
  };
  return [
    "---",
    row("schema_version", 1),
    row("id", id),
    row("type", void 0, pick2("type", guess?.type)),
    row("status", void 0, pick2("status")),
    row("team", c?.team),
    row("flows", c?.flow ? `[${c.flow}]` : "[]").replace(/"/g, ""),
    row("started_at", void 0, c?.started_at ? `Con zona horaria. Primera degradaci\xF3n medida: ${c.started_at}` : "Con zona horaria, por ejemplo 2026-01-15T10:30:00-05:00"),
    row("detected_at", void 0),
    row("resolved_at", void 0),
    row("origin_service", void 0, guess?.origin ? `Propuesto: ${guess.origin}` : void 0),
    row("root_cause_type", void 0, pick2("root_cause_type")),
    row("root_cause", void 0, "Una l\xEDnea con la causa confirmada"),
    row("attack_pattern", void 0, "Obligatorio si type es ataque"),
    row("signature", void 0, "Texto o c\xF3digo de error que lo identifica"),
    row("affected_users", void 0),
    row("fixed_in", void 0, "Versi\xF3n que lo corrige"),
    row("diagnosis_was", c ? void 0 : "sin-diagnostico", pick2("diagnosis_was")),
    "---",
    "",
    "<!-- No incluyas nombres de clientes, documentos, tel\xE9fonos, correos ni credenciales. Lo que no sepas, d\xE9jalo vac\xEDo. -->",
    "",
    ...sections.flatMap((title) => [`## ${title}`, "", ...hints[title] ? [`<!-- ${hints[title].replace(/--+>?/g, "-")} -->`, ""] : []])
  ].join("\n");
}
function readPostmortem(text3) {
  const [, front, rest] = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(text3) ?? [];
  if (front === void 0) throw new UserError("El post-mortem empieza con una cabecera YAML entre dos l\xEDneas ---. Genera la plantilla con postmortem new <caso>");
  let header;
  try {
    header = (0, import_yaml9.parse)(front) ?? {};
  } catch (error) {
    throw new UserError(`La cabecera no es YAML v\xE1lido: ${error.message.split("\n")[0]}`);
  }
  const body2 = Object.fromEntries(rest.replace(/<!--[\s\S]*?-->/g, "").split(/^## /m).slice(1).map((part) => {
    const [title, ...lines2] = part.split("\n");
    return [title.trim(), lines2.join("\n").trim()];
  }));
  const missing = [...required, ...header.type === "ataque" ? ["attack_pattern"] : []].filter((k) => empty(header[k]));
  missing.push(...needed.filter((title) => !body2[title]).map((title) => `secci\xF3n "${title}"`));
  const wrong = check("postmortem", Object.fromEntries(Object.entries(header).filter(([, v]) => !empty(v)))).filter((e) => !e.startsWith("Falta "));
  for (const k of times) if (!empty(header[k]) && (!/T\d{2}:\d{2}.*(Z|[+-]\d{2}:\d{2})$/.test(String(header[k])) || Number.isNaN(Date.parse(String(header[k]))))) wrong.push(`${k}: usa fecha, hora y zona, por ejemplo 2026-01-15T10:30:00-05:00`);
  const order = times.map((k) => header[k]).filter((t) => !empty(t)).map((t) => Date.parse(String(t)));
  if (order.some((t, i) => i && t < order[i - 1])) wrong.push("las horas no est\xE1n en orden: started_at, detected_at, resolved_at");
  if (!empty(header.team) && !teamNames().includes(String(header.team))) wrong.push(`team: no existe '${header.team}'. Equipos: ${teamNames().join(", ")}`);
  if (wrong.length) throw new UserError(`El post-mortem tiene errores:
${wrong.map((w) => `- ${w}`).join("\n")}`);
  return { header, body: body2, missing, warnings: [...recommended.filter((k) => empty(header[k])), ...sections.filter((t) => !needed.includes(t) && !body2[t]).map((t) => `secci\xF3n "${t}"`)] };
}
function settle2(marks, origin) {
  const measured = marks.filter((m) => !m.startsWith("error @"));
  const real = measured.filter((m) => m.toLowerCase().includes(origin.toLowerCase()));
  if (!measured.length) return { kept: marks, discarded: [] };
  if (!real.length) return { kept: marks.filter((m) => !measured.includes(m)), discarded: measured, note: `la causa real no estaba entre las ${measured.length} que midi\xF3 el diagn\xF3stico` };
  const discarded = measured.filter((m) => !real.includes(m));
  return { kept: marks.filter((m) => !discarded.includes(m)), discarded, note: `de ${measured.length} causas medidas, la real fue: ${real.join("; ")}${discarded.length ? `. No lo eran: ${discarded.join("; ")}` : ""}` };
}
function newPostmortem(id) {
  const path = file2(slug(id, "el caso"));
  if (existsSync20(path)) throw new UserError(`Ya existe ${path}`);
  const c = existsSync20(join23(caseDir2(id), "case.yaml")) ? readCase(id) : void 0;
  mkdirSync15(caseDir2(id), { recursive: true });
  writeFileSync16(path, template(id, c));
  return `post-mortem: ${path}`;
}
function loadPostmortem(args) {
  const { values, positionals: positionals2 } = parseArgs9({ args, allowPositionals: true, options: { check: { type: "boolean", default: false } } });
  const [source2] = positionals2;
  if (!source2) throw new UserError("Indica el caso o el archivo del post-mortem");
  const path = /^[a-z0-9][a-z0-9-]*$/.test(source2) && existsSync20(file2(source2)) ? file2(source2) : source2;
  if (!path.endsWith(".md") || !existsSync20(path)) throw new UserError(`No existe el post-mortem '${source2}'. Solo se acepta Markdown (.md)`);
  const raw = readFileSync22(path, "utf8");
  const text3 = mask(raw);
  const { header, body: body2, missing, warnings } = readPostmortem(text3);
  const notes = [...warnings.length ? [`vac\xEDos, no obligatorios: ${warnings.join(", ")}`] : [], ...text3 === raw ? [] : ["se ocultaron datos personales o credenciales del texto"]];
  if (missing.length) throw new UserError(`Falta completar: ${missing.join(", ")}`);
  const id = slug(String(header.id), "el id del post-mortem");
  const before = existsSync20(join23(caseDir2(id), "case.yaml")) ? readCase(id) : void 0;
  if (before && !before.status) throw new UserError(`'${id}' no es un caso de un incidente`);
  const diagnosed = before?.evidence || before?.proposed || before && !before.closed;
  if (diagnosed && header.diagnosis_was === "sin-diagnostico") throw new UserError("Ese caso s\xED tiene un diagn\xF3stico: indica en diagnosis_was si fue correcto, parcial o incorrecto");
  if (!diagnosed && header.diagnosis_was !== "sin-diagnostico") throw new UserError(`No hay un diagn\xF3stico guardado para '${id}': usa diagnosis_was: sin-diagnostico, o el id del caso`);
  const field2 = (key) => empty(header[key]) ? void 0 : String(header[key]);
  const guess = diagnosed ? proposal(before) : void 0;
  const compared = guess ? [["tipo", guess.type, field2("type")], ["origen", guess.origin, field2("origin_service")], ["causa", guess.root_cause, field2("root_cause")]].map(([what, was, real]) => `${what}: propuesto "${was ?? "nada"}" | real "${real}"`) : [];
  const clash = guess && header.diagnosis_was === "correcto" && !same(guess.origin, field2("origin_service"));
  const status3 = !guess || header.diagnosis_was === "correcto" && !clash ? "aprobado" : "corregido";
  const alerts = [
    ...clash ? ["AVISO: dice que el diagn\xF3stico fue correcto, pero el servicio origen es otro. El caso queda como corregido"] : [],
    ...before && ["aprobado", "rechazado"].includes(before.status) && status3 === "corregido" ? [`AVISO: el caso estaba ${before.status}. El post-mortem lo corrige`] : []
  ];
  const settled3 = settle2([...before?.fingerprint ?? [], ...before?.discarded ?? []], field2("origin_service"));
  const summary = [...compared, ...settled3.note ? [settled3.note] : [], ...alerts, ...notes];
  if (values.check) return [`post-mortem v\xE1lido: ${id}`, ...summary, `quedar\xEDa: ${status3}. No se guard\xF3 nada`].join("\n");
  const by = reviewer(field2("team"));
  mkdirSync15(caseDir2(id), { recursive: true });
  writeFileSync16(file2(id), text3);
  writeCase({
    schema_version: 1,
    ...before,
    id,
    status: status3,
    closed: true,
    team: field2("team"),
    flow: before?.flow ?? header.flows?.[0],
    title: before?.title ?? field2("root_cause"),
    type: field2("type"),
    origin: field2("origin_service"),
    root_cause: field2("root_cause"),
    root_cause_type: field2("root_cause_type"),
    attack_pattern: field2("attack_pattern"),
    signature: field2("signature"),
    affected_users: field2("affected_users"),
    started_at: field2("started_at"),
    resolved_at: field2("resolved_at"),
    fixed_in: field2("fixed_in"),
    worked: body2["Soluci\xF3n aplicada"].slice(0, 600),
    diagnosis_was: field2("diagnosis_was"),
    fingerprint: settled3.kept,
    discarded: settled3.discarded,
    ...guess ? { proposed: guess } : {},
    reviews: [...before?.reviews ?? [], { verdict: status3, by, at: (/* @__PURE__ */ new Date()).toISOString(), note: "post-mortem" }]
  });
  return [`caso ${id}: ${status3} y cerrado con su post-mortem`, ...summary, publishCase(id)].join("\n");
}

// src/scan.ts
var import_yaml10 = __toESM(require_dist(), 1);
import { parseArgs as parseArgs10 } from "node:util";
var number2 = (value) => Number(value ?? 0);
var lookback = 3 * 36e5;
function verdict(attacks, missing, edge2, suspicions = []) {
  if (attacks.length) return "ATAQUE";
  if (edge2 === "contenido en el borde") return "ATAQUE, contenido en el borde. No lleg\xF3 a los servicios";
  if (edge2 === "lleg\xF3 al origen") return "SOSPECHOSO: el borde dej\xF3 pasar un pico que los servicios no muestran como ataque";
  if (suspicions.length) return `SOSPECHOSO: ${suspicions.join("; ")}`;
  if (missing.length) return "NO REVISADO, salvo que una secci\xF3n muestre un ataque";
  return "SIN SE\xD1ALES, salvo que una secci\xF3n muestre algo distinto de escaneos rechazados o errores del tr\xE1fico leg\xEDtimo";
}
function authChanges(rows) {
  const accepted = rows.filter((r) => r.reason === acceptedCredential);
  const others = rows.filter((r) => r.reason !== acceptedCredential);
  const loud = others.filter((r) => number2(r.total) >= 20 && number2(r.total) > number2(r.base) * 2);
  const rare = others.filter((r) => number2(r.total) < 20 && !number2(r.base));
  return [...accepted, ...loud, ...rare].slice(0, 30);
}
var greatest = ["ips", "routes", "agents"];
var identity = { routes: ["service", "method", "route"], clients: ["client"], "auth-errors": ["type", "client", "reason"], probing: ["service", "kind", "status", "client"] };
var same2 = (keys, a) => (b) => keys.every((k) => a[k] === b[k]);
function merged(rows, keys) {
  const join25 = (a, b) => Object.fromEntries(Object.entries(a).map(([k, value]) => {
    if (keys.includes(k)) return [k, value];
    if (k === "examples") return [k, [...new Set(`${value} ${b[k]}`.split(" "))].slice(0, 10).join(" ")];
    if (typeof value !== "number") return [k, value];
    return [k, greatest.includes(k) ? Math.max(value, number2(b[k])) : value + number2(b[k])];
  }));
  return Object.values(Object.groupBy(rows, (r) => JSON.stringify(keys.map((k) => r[k])))).map((group) => group.reduce(join25)).sort((a, b) => number2(b.total) - number2(a.total));
}
function suspects(clients) {
  const fresh = (r) => number2(r.base) <= number2(r.total) * 0.02;
  const rejected = clients.filter((r) => fresh(r) && number2(r.s4xx) >= number2(r.total) * 0.5).sort((a, b) => number2(b.s4xx) - number2(a.s4xx)).slice(0, 5);
  const others = clients.filter((r) => !rejected.includes(r)).sort((a, b) => Number(fresh(b)) - Number(fresh(a)) || number2(b.total) - number2(a.total));
  return [...rejected, ...others].slice(0, 8);
}
function covering(odd, found, keys, limit) {
  const totals = odd.map((r) => found.map((rows) => number2(rows.find(same2(keys, r))?.total)));
  const strong = totals.map((own) => own.map((total2) => total2 > 0 && total2 >= Math.max(...own) / 2));
  const chosen = [];
  const part = (n3) => chosen.find((i) => strong[n3][i]);
  while (chosen.length < limit) {
    const gains = found.map((_, i) => odd.filter((_2, n3) => part(n3) === void 0 && strong[n3][i]).length);
    const best = gains.indexOf(Math.max(...gains));
    if (!gains[best]) break;
    chosen.push(best);
  }
  return odd.map((_, n3) => part(n3));
}
async function batches(items, size, work) {
  const done = [];
  for (let i = 0; i < items.length; i += size) done.push(...await Promise.all(items.slice(i, i + size).map((item, j) => work(item, i + j))));
  return done;
}
async function scan(args) {
  const option = { type: "string" };
  const { values } = parseArgs10({ args, options: { from: option, to: option } });
  const context2 = setting();
  const { org: org2, team: team2, budgets } = context2;
  const window2 = values.from || values.to ? readWindow(values.from, values.to, budgets.max_window) : latest(budgets.max_window);
  const zone = org2.timezone;
  const { id, dir, source: source2, save: save2, missing, cost, take, finish, alike, border } = record(telemetry(org2), context2, window2, void 0, "revisi\xF3n");
  const suffix = org2.naming?.workload_suffix ?? "";
  const plain2 = (name2) => suffix && name2.endsWith(suffix) ? name2.slice(0, -suffix.length) : name2;
  const entry = [...team2.services.filter((s) => org2.entry_layers?.includes(s.layer)).map((s) => s.name), ...org2.security?.auth_workload ? [org2.security.auth_workload] : []].join(",");
  const judge2 = async () => (await batches(aligned(window2, 30), 4, (part) => assess(source2, part, budgets.scan_limit_gb, zone).then(({ report, scanned_gb }) => {
    cost.gb += scanned_gb;
    return [report];
  }).catch((error) => {
    if (!(error instanceof UserError)) throw error;
    missing.push(`triage desde ${local(part.from, zone)}: ${error.message}`);
    return [];
  }))).flat();
  const divided = async (name2, params3, parts, size = 3) => ({ parts, found: await batches(parts, size, (part, i) => take(name2, params3, part, `${name2}-${i + 1}`)) });
  const nowhere = { parts: [], found: [] };
  const before = { from: new Date(Date.parse(window2.from) - lookback).toISOString(), to: window2.from };
  const hours2 = [...aligned(before, 60), ...aligned(window2, 60)];
  const blocks = aligned(window2, 120);
  const failed = (name2) => missing.some((m) => m.startsWith(`${name2}:`));
  const comparable = { routes: 3, clients: 3, "auth-errors": 4, probing: 4 };
  const servicesOf = (rows) => [...new Set(rows.map((r) => plain2(String(r.service))))].join(",");
  async function lastWeek(name2, odd, params3, measured) {
    if (!weekly || !odd.length) return odd.map((r) => ({ ...r, usual_week_before: "sin comparar" }));
    const parts = covering(odd, measured.found, identity[name2], comparable[name2]);
    const week = new Map(await Promise.all([...new Set(parts)].filter((i) => i !== void 0).map(async (i) => [i, await take(name2, params3(odd.filter((_, n3) => parts[n3] === i)), measured.parts[i], `comparacion-${name2}-${i + 1}`, 7)])));
    return odd.map((r, n3) => {
      const i = parts[n3];
      if (i === void 0 || failed(`comparacion-${name2}-${i + 1}`)) return { ...r, usual_week_before: "sin comparar" };
      const row = week.get(i).find(same2(identity[name2], r));
      return { ...r, usual_week_before: !row || number2(row.total) <= number2(row.base) * 2 ? "s\xED" : "no" };
    });
  }
  async function otherDays(measured) {
    const rows = merged(measured.found.flat(), identity.probing);
    const odd = rows.filter((r) => ["bypass", "payload"].includes(String(r.kind)) && String(r.status).startsWith("2"));
    const parts = covering(odd, measured.found, identity.probing, comparable.probing);
    const days = [["day_before", 1], ...weekly ? [["week_before", 7]] : []];
    const past2 = new Map(await Promise.all([...new Set(parts)].filter((i) => i !== void 0).flatMap((i) => days.map(async ([column, back2]) => [`${column} ${i}`, await take("probing", { services: servicesOf(odd.filter((_, n3) => parts[n3] === i)) }, shift(measured.parts[i], back2), `comparacion-probing-${i + 1}-${back2}`)]))));
    const total2 = (r, column, back2) => {
      const i = parts[odd.indexOf(r)];
      const other = i === void 0 ? void 0 : past2.get(`${column} ${i}`);
      if (!other || failed(`comparacion-probing-${i + 1}-${back2}`)) return "sin comparar";
      return other.filter(same2(["service", "kind", "status"], r)).reduce((n3, o) => n3 + number2(o.total), 0);
    };
    return [...odd, ...digest.probing(rows.filter((r) => !odd.includes(r)))].slice(0, 15).map((r) => ({ ...r, day_before: odd.includes(r) ? total2(r, "day_before", 1) : "", week_before: odd.includes(r) ? total2(r, "week_before", 7) : "" }));
  }
  const whole2 = ["images", "node-access", "load-balancers", "network-spikes", "cpu-spikes"];
  const [reports, routing, visitors, probing, logins, loginsBefore, ...rest] = await Promise.all([
    judge2(),
    entry ? divided("routes", { services: entry }, blocks) : nowhere,
    entry ? divided("clients", { services: entry }, blocks) : nowhere,
    divided("probing", {}, hours2, 5),
    divided("auth-errors", {}, blocks),
    take("auth-errors", {}, before, "auth-errors-antes"),
    ...whole2.map((name2) => take(name2, {}))
  ]);
  const weekly = reports.some((r) => r.compared_with.includes("7 d\xEDas antes"));
  const routes = merged(routing.found.flat(), identity.routes);
  const clients = merged(visitors.found.flat(), identity.clients);
  const auth = authChanges(merged(logins.found.flat(), identity["auth-errors"]));
  for (const [name2, rows] of [["routes", routes], ["clients", clients], ["auth-errors", merged(logins.found.flat(), identity["auth-errors"])]]) save2(name2, csv(rows, Object.keys(operations[name2].columns)));
  const split = hours2.filter((part) => part.from < window2.from).length;
  const [earlier, probes2] = [probing.found.slice(0, split).flat(), probing.found.slice(split).flat()];
  const strongest2 = [...reports.flatMap((r) => r.attacks)].sort((a, b) => b.total - a.total);
  const surges = strongest2.filter((a, i) => strongest2.findIndex((o) => o.service === a.service && o.endpoint === a.endpoint) === i);
  const inside = bypassSignals(probes2, exposed(org2, team2));
  const bypass = bypassSignals([...earlier, ...probes2], exposed(org2, team2));
  const early = bypass.length > 0 && (!inside.length || bypassSignals(earlier, exposed(org2, team2)).length > 0);
  const attacks = [...surges, ...bypass];
  const accepted = (rows) => rows.some((r) => r.reason === acceptedCredential);
  const reasons = (logins2, seen2, when = "") => [...accepted(logins2) ? [`el login acept\xF3 una credencial de cliente que no ten\xEDa permiso para esa operaci\xF3n${when}`] : [], ...traversed(seen2).map((service2) => `path traversal con respuesta correcta en ${service2}${when}`)];
  const suspicions = [...reasons(auth, probes2), ...reasons(loginsBefore, earlier, ", antes de la ventana")];
  const [followed, oddRoutes, oddClients, oddAuth, oddProbes] = await Promise.all([
    Promise.all([...surges.slice(0, 2), ...bypass.slice(0, 1).flatMap(actors)].map((attack, i) => follow(attack, i, take, attack.client && early ? { ...window2, from: before.from } : window2, plain2(attack.service), zone))).then((all) => all.flat()),
    lastWeek("routes", digest.routes(routes), (own) => ({ services: servicesOf(own) }), routing),
    lastWeek("clients", suspects(clients), () => ({ services: entry }), visitors),
    lastWeek("auth-errors", auth, () => ({}), logins),
    otherDays(probing)
  ]);
  const atEdge = await border(Promise.resolve({ attacks, measured: reports.length > 0, started: firstSeen(followed), route: attacks[0] && !attacks[0].client ? routes.find((r) => r.service === attacks[0].service)?.route : void 0, zones: attacks[0] ? zonesOf(org2, plain2(attacks[0].service)) : [] }));
  const slow = reports.flatMap((r) => r.slow_dependencies);
  const sections2 = [
    ...followed,
    ["routes", oddRoutes],
    ["clients", oddClients],
    ["probing, con las 3 horas anteriores", oddProbes],
    ["auth-errors", oddAuth],
    ["auth-errors antes de la ventana", authChanges(loginsBefore).slice(0, 10)],
    ...whole2.map((name2, i) => [name2, rest[i].slice(0, 10)])
  ];
  const marks = fingerprint(attacks.map((a) => ({ type: "ataque", role: "origen posible", where: `${a.service}, ${a.endpoint}` })).concat(atEdge?.cause ? [{ type: "ataque", role: "origen posible", where: atEdge.cause.where }] : []), []);
  const past = await alike(marks);
  const text3 = [
    `evidencia ${id} | ${local(window2.from, zone)} a ${local(window2.to, zone)} | GB: ${cost.gb.toFixed(1)}`,
    `resultado: ${verdict(attacks, missing.filter((m) => !m.startsWith("comparacion-")), atEdge?.state, suspicions)}`,
    `antes de la ventana, de ${local(before.from, zone)} a ${local(before.to, zone)}: ${early ? "ya hab\xEDa bypass" : "sin un bypass que alcance para ataque"}. Ah\xED se revisan el sondeo y la autenticaci\xF3n, no el volumen`,
    "comparaci\xF3n: base es un d\xEDa antes. usual_week_before dice si ese nivel ya era normal hace 7 d\xEDas. day_before y week_before cuentan lo mismo a esa hora en esos d\xEDas. Que algo se repita no prueba que sea leg\xEDtimo",
    ...status(followed),
    `revisado: ${Math.max(0, ...reports.map((r) => r.reviewed.services))} servicios y ${reports.reduce((n3, r) => n3 + r.reviewed.requests, 0)} requests, frente a ${[...new Set(reports.flatMap((r) => r.compared_with))].join(" y ") || "nada"}`,
    `## ataques
${attacks.length ? (0, import_yaml10.stringify)(attacks, { lineWidth: 0 }).trimEnd() : "ninguno"}`,
    ...slow.length ? [`## dependencias lentas
${(0, import_yaml10.stringify)(slow.slice(0, 3), { lineWidth: 0 }).trimEnd()}`] : [],
    ...seen(past),
    ...borderText(atEdge, zone),
    ...sections2.filter(([, rows]) => rows.length).map(([title, rows]) => `## ${title}
${csv(rows, Object.keys(rows[0]))}`),
    `## revisado y sin nada an\xF3malo
${sections2.filter(([, rows]) => !rows.length).map(([title]) => title).join(", ") || "nada"}`,
    `## no medido
${[...new Set(missing)].join("\n") || "nada"}`,
    `Tabla completa: evidence --id ${id} --section <secci\xF3n>. Secciones: ${sectionsOf(dir)}`
  ].join("\n\n");
  return finish(text3, marks);
}

// src/template.ts
function note2(schema, required2) {
  const tags = [];
  if (required2) tags.push("Obligatorio.");
  else if (schema["x-required-for"]) tags.push(`Obligatorio para ${schema["x-required-for"].map((u) => u === "bugs" ? "bugs" : "ataques").join(" y ")}.`);
  else if (schema["x-recommended"]) tags.push("Recomendado.");
  if (schema.enum) tags.push(`Opciones: ${schema.enum.join(", ")}.`);
  return [schema.description, ...tags].filter(Boolean).join(" ");
}
function render2(schema, values, indent, picks) {
  return Object.entries(schema.properties ?? {}).flatMap(([key, raw]) => {
    const child = deref(raw);
    const isModule = Boolean(schema.properties?.telemetry && schema.properties.code) && key in moduleSchemas;
    if (isModule && !picks[key]) return [];
    const lines2 = [`${indent}# ${note2(child, schema.required?.includes(key) ?? false)}`];
    const module = child["x-module"];
    if (module) {
      const config = moduleSchemas[module][picks[module]];
      return [...lines2, `${indent}${key}:`, ...render2(config, {}, `${indent}  `, picks)];
    }
    if (child.properties) {
      return [...lines2, `${indent}${key}:`, ...render2(child, isModule ? { name: picks[key] } : {}, `${indent}  `, picks)];
    }
    if (child.items?.properties) {
      const item = render2(child.items, {}, `${indent}    `, picks);
      const first = item.findIndex((line2) => !line2.trimStart().startsWith("#"));
      item[first] = `${indent}  - ${item[first].trimStart()}`;
      return [...lines2, `${indent}${key}:`, ...item.map((line2, i) => i < first ? line2.replace("    #", "  #") : line2)];
    }
    if (child["x-key"]) {
      const entry = child.additionalProperties;
      const body2 = entry.properties ? render2(entry, {}, `${indent}    `, picks) : [];
      return [...lines2, `${indent}${key}:`, `${indent}  ${child["x-key"]}:`, ...body2];
    }
    if (child.type === "array") return [...lines2, `${indent}${key}: []`];
    const needed2 = schema.required?.includes(key) || child["x-required-for"];
    const value = values[key] ?? (needed2 ? child.default : void 0);
    return [...lines2, `${indent}${key}:${value === void 0 ? "" : ` ${value}`}`];
  });
}
function template2(schema, values, picks = {}) {
  return `${render2(schema, values, "", picks).join("\n")}
`;
}

// src/cli.ts
var usage = `uso:
  org list | path | use <org> | add <carpeta o url de git> | sync | remote [url] | push
  org new <org> [--telemetry <m\xF3dulo>] [--code <m\xF3dulo>] [--network <m\xF3dulo>] [--dir <carpeta>]
  team list | path [equipo] | use <equipo> | new <equipo>
  validate [archivo] [--dir <carpeta de la organizaci\xF3n>] [--use bugs,attacks] [--live]
  context [flujo]
  triage --from <ISO-8601> --to <ISO-8601>
  evidence --flow <flujo> | --services <a,b> --from <ISO-8601> --to <ISO-8601>
  evidence --id <id> [--section <operaci\xF3n>]
  scan [--from <ISO-8601> --to <ISO-8601>]   (sin fechas, revisa lo \xFAltimo que permite max_window)
  patterns ["<patr\xF3n>, <patr\xF3n>"]
  diagnosis --evidence <id>   (lee el diagn\xF3stico en YAML por la entrada est\xE1ndar, lo valida y lo guarda)
  agent-check <agente>   (valida por la entrada est\xE1ndar la respuesta de un agente)
  case --evidence <id>   (lee la descripci\xF3n por la entrada est\xE1ndar)
  case --evidence <id> --attach <archivo>.html
  case list [--pending] | show <caso>
  case review <caso> --verdict aprobado|corregido|rechazado [--cause <texto>] [--origin <servicio>] [--type bug|incidente|ataque] [--worked <texto>] [--note <texto>]
  postmortem new <caso>
  postmortem load <caso o archivo.md> [--check]
  cost [last | show <caso o evidencia> | summary [--by tipo|equipo|modelo|mes|entorno] [--from] [--to]]
  diagrams [auto | manual]
  telemetry [list | <operaci\xF3n>]
  code [list | <operaci\xF3n>]
  network [status | login | check | on | off | logout | list | <operaci\xF3n>] [--extra]
  network schema --text <palabra>
  network explore --evidence <id> --name <nombre> --purpose <pregunta> --dataset <dato> --select nombre=campo,... [--where campo=valor] --from --to
  network learned | use <consulta> | candidates <caso> | learn <caso> --query <consulta> --interpretation <texto> [--limits <texto>] | forget <consulta>
  install [--ref <rama>]   (instala el plugin y configura esta m\xE1quina, en tu terminal)
  setup [--use bugs,attacks,network] [--check] [--skip-login] [--diagrams yes|no]
  models [<modelo de los agentes> | inherit]   (del entorno actual)
  agents [--check]   (instala los agentes en Codex)
  get <campo de la organizaci\xF3n>
  modules
  migrate <org> --from <carpeta del plugin V1> [--dir <carpeta>]`;
var forwarded = ["telemetry", "code", "evidence", "scan", "case", "diagnosis", "postmortem", "cost", "network"].includes(process.argv[2]);
var wrongFlag = (error) => error.code?.startsWith("ERR_PARSE_ARGS");
var fail = (error) => {
  const command2 = process.argv[2];
  const hint = usage.split("\n").filter((l) => l.trimStart().startsWith(`${command2} `)).join("\n");
  process.stderr.write(wrongFlag(error) ? `Opci\xF3n no v\xE1lida en '${command2}': ${error.message.split(".")[0]}${hint ? `. Uso:
${hint}` : ""}
` : `${named(error.message)}
`);
};
var read2 = () => parseArgs11({
  args: process.argv.slice(2, forwarded ? 3 : void 0),
  allowPositionals: true,
  options: {
    telemetry: { type: "string" },
    code: { type: "string" },
    network: { type: "string" },
    dir: { type: "string" },
    diagrams: { type: "string" },
    from: { type: "string" },
    to: { type: "string" },
    use: { type: "string", default: "bugs,attacks" },
    ref: { type: "string", default: "main" },
    live: { type: "boolean", default: false },
    json: { type: "boolean", default: false },
    check: { type: "boolean", default: false },
    "skip-login": { type: "boolean", default: false }
  }
});
var parsed;
try {
  parsed = read2();
} catch (error) {
  fail(error);
  process.exit(1);
}
var { values: flags, positionals } = parsed;
var [command, action, name] = positionals;
var print = (text3) => void process.stdout.write(`${named(text3)}
`);
function create(file3, content) {
  if (existsSync21(file3)) throw new UserError(`Ya existe ${file3}`);
  mkdirSync16(join24(file3, ".."), { recursive: true });
  writeFileSync17(file3, content);
}
function pick(kind, module) {
  const options2 = Object.keys(moduleSchemas[kind]);
  if (!module || !options2.includes(module)) throw new UserError(`Indica --${kind} con una de estas opciones: ${options2.join(", ")}`);
  return module;
}
function newOrgDir(org2) {
  return resolve3(flags.dir ?? join24(home, "orgs", org2));
}
function addOrg(source2) {
  if (!source2) throw new UserError("Indica la carpeta o la url de git de la organizaci\xF3n");
  if (existsSync21(source2)) {
    registerOrg(slug(load(join24(source2, "org.yaml")).org, "el campo org de org.yaml"), source2);
    return;
  }
  const orgs = join24(home, "orgs");
  mkdirSync16(orgs, { recursive: true });
  const temp = mkdtempSync(join24(orgs, ".nueva-"));
  try {
    execFileSync5("git", ["clone", "--quiet", "--", source2, temp], { stdio: "inherit" });
    const org2 = slug(load(join24(temp, "org.yaml")).org, "el campo org de org.yaml");
    const dir = join24(orgs, org2);
    if (existsSync21(dir)) throw new UserError(`Ya existe ${dir}`);
    renameSync(temp, dir);
    registerOrg(org2, dir);
  } finally {
    rmSync7(temp, { recursive: true, force: true });
  }
}
function sync(dir) {
  if (!remoteOf(dir)) return "carpeta local";
  const state = pull(dir) ? "actualizada" : "sin actualizar";
  try {
    return `${state}, \xFAltima versi\xF3n del ${git(dir, "log", "-1", "--format=%cs")}`;
  } catch {
    return "sin commits";
  }
}
function org() {
  switch (action) {
    case "list":
      for (const [org2, dir] of Object.entries(readConfig().orgs)) print(`${org2 === readConfig().org ? "* " : "  "}${org2}: ${dir}`);
      return;
    case "path":
      return print(orgDir());
    case "use": {
      orgDir(name);
      writeConfig({ ...readConfig(), org: name, team: void 0, ready: void 0 });
      return print(`organizaci\xF3n activa: ${name}`);
    }
    case "add":
      addOrg(name);
      return print(`organizaci\xF3n activa: ${readConfig().org} (${orgDir()})`);
    case "sync":
      return print(sync(orgDir()));
    case "remote":
      return print(name ? link(orgDir(), name, readConfig().org) : remoteOf(orgDir()) ?? "sin repositorio remoto");
    case "push": {
      if (!remoteOf(orgDir())) throw new UserError("La organizaci\xF3n no tiene repositorio remoto. Enl\xE1zalo con org remote <url>");
      return print(publish(orgDir(), ["org.yaml", "teams"], "Actualiza la organizaci\xF3n y sus equipos"));
    }
    case "new": {
      const dir = newOrgDir(slug(name, "la organizaci\xF3n"));
      const picks = flags.network ? { network: pick("network", flags.network) } : {};
      if (flags.telemetry || !flags.network) picks.telemetry = pick("telemetry", flags.telemetry);
      if (flags.code) picks.code = pick("code", flags.code);
      create(join24(dir, "org.yaml"), template2(orgSchema, { org: name }, picks));
      registerOrg(name, dir);
      return print(join24(dir, "org.yaml"));
    }
    default:
      throw new UserError(usage);
  }
}
function team() {
  switch (action) {
    case "list":
      for (const team2 of teamNames()) print(`${team2 === readConfig().team ? "* " : "  "}${team2}: ${teamFile(team2)}`);
      return;
    case "path":
      return print(teamFile(name));
    case "use":
      teamFile(name);
      writeConfig({ ...readConfig(), team: name });
      return print(`equipo activo: ${name}`);
    case "new": {
      const file3 = join24(orgDir(), "teams", `${slug(name, "el equipo")}.yaml`);
      create(file3, template2(teamSchema, { team: name }));
      writeConfig({ ...readConfig(), team: name });
      return print(file3);
    }
    default:
      throw new UserError(usage);
  }
}
function show2(title, { errors, warnings }) {
  print(`${title}: ${errors.length ? `${errors.length} errores` : "v\xE1lido"}${warnings.length ? `, ${warnings.length} avisos` : ""}`);
  for (const error of new Set(errors)) print(`  ERROR ${error}`);
  for (const warning of new Set(warnings)) print(`  aviso ${warning}`);
  return errors.length === 0;
}
function readUses() {
  const uses2 = flags.use.split(",");
  if (uses2.some((u) => !["bugs", "attacks", "network"].includes(u))) throw new UserError("--use acepta bugs, attacks y network, separados por coma");
  return uses2;
}
async function validate(file3) {
  const uses2 = readUses();
  const dir = flags.dir ? resolve3(flags.dir) : void 0;
  if (dir && file3) throw new UserError("Usa un archivo o --dir, no ambos");
  const data = file3 ? load(file3) : void 0;
  const isOrg = data && "modules" in data;
  const org2 = isOrg ? data : loadOrg(dir);
  let ok = file3 && !isOrg ? true : show2(`organizaci\xF3n ${org2.org}`, validateOrg(org2, uses2));
  const tidy = file3 ? true : [show2("estructura", validateStructure(dir ?? orgDir())), show2("casos", validateCases(dir ?? orgDir()))].every(Boolean);
  if (!ok || isOrg) {
    process.exitCode = ok ? 0 : 1;
    return;
  }
  ok = tidy;
  const active = teamNames(dir).map((t) => loadTeam(t, dir));
  const teams = data ? [data] : active;
  for (const team2 of teams) {
    const report = validateTeam(team2, org2, uses2);
    if (flags.live && !report.errors.length) {
      report.errors.push(...(await validateLive(org2, team2)).errors);
    }
    ok = show2(`equipo ${team2.team}`, report) && ok;
  }
  ok = show2("cat\xE1logo de servicios", validateCatalog(data ? [...active.filter((t) => t.team !== data.team), data] : active)) && ok;
  process.exitCode = ok ? 0 : 1;
}
function migrate() {
  const from = flags.from;
  if (!from) throw new UserError("Indica --from con la carpeta del plugin V1");
  const dir = newOrgDir(slug(action, "la organizaci\xF3n"));
  create(join24(dir, "org.yaml"), (0, import_yaml11.stringify)(migrateOrg(load(join24(from, "config", "org.yaml")), action)));
  for (const team2 of teamNames(from).filter((t) => t !== "_template")) {
    create(join24(dir, "teams", `${team2}.yaml`), (0, import_yaml11.stringify)(migrateTeam(load(join24(from, "teams", `${team2}.yaml`)))));
  }
  registerOrg(action, dir);
  print(dir);
}
var greeting = () => {
  const config = readConfig();
  if (!config.org) return "Sin organizaci\xF3n configurada. No se puede diagnosticar: sugiere /ops:setup.";
  const state = sync(orgDir());
  const org2 = loadOrg();
  const { errors } = validateOrg(org2, []);
  if (errors.length) return `El manifiesto de la organizaci\xF3n '${config.org}' tiene errores. Sugiere /ops:validate.`;
  const warning = expiry(org2.org);
  if (!config.team) return `Organizaci\xF3n activa: ${config.org} (${state}). Sin equipo activo: sugiere /ops:team.`;
  return `Organizaci\xF3n activa: ${config.org} (${state}). Equipo activo: ${config.team}.${config.ready ? ` Listo para: ${config.ready.join(", ") || "nada, sugiere /ops:setup"}.` : ""} Para incidentes productivos usa la skill flow-diagnosis.${warning ? ` AVISO: ${warning}.` : ""}`;
};
async function runTriage() {
  const { org: org2, budgets } = setting();
  const { report } = await assess(telemetry(org2), readWindow(flags.from, flags.to, budgets.max_window), budgets.scan_limit_gb, org2.timezone);
  print((0, import_yaml11.stringify)(report, { lineWidth: 0 }).trimEnd());
}
async function setup() {
  if (flags.diagrams && !["yes", "no"].includes(flags.diagrams)) throw new UserError("--diagrams lleva yes o no");
  const uses2 = readUses();
  const org2 = loadOrg();
  if (validateOrg(org2, uses2).errors.length) throw new UserError(`El manifiesto no es v\xE1lido para ese uso. Ejecuta validate --use ${flags.use}`);
  const { telemetry: telemetry2, code: code2 } = org2.modules;
  const mode = { check: flags.check, skipLogin: flags["skip-login"] };
  const link2 = (m) => connect(m.name, access[m.name], m.config, mode, print);
  const edge2 = uses2.includes("network") && await status2(print).catch((error) => {
    if (!(error instanceof UserError)) throw error;
    print(`== red
FALTA: ${error.message}`);
    return false;
  });
  const measured = uses2.some((u) => u !== "network") && telemetry2 !== void 0 && link2(telemetry2);
  const readable = uses2.includes("bugs") && code2 !== void 0 && link2(code2);
  if (flags.diagrams === "yes") ensureDrawer(flags.check, print);
  const ready = uses2.filter((u) => u === "network" ? edge2 : measured && (u === "attacks" || readable));
  if (ready.join() === "network") print("Solo red: ver\xE1s qu\xE9 pas\xF3 en el borde. El impacto en los servicios queda sin medir");
  else if (!uses2.includes("bugs")) print("Sin acceso al c\xF3digo: en un ataque, la vulnerabilidad queda sin confirmar");
  print(`Listo para: ${ready.join(", ") || "nada"}`);
  if (ready.length < uses2.length) print(`No est\xE1 listo para: ${uses2.filter((u) => !ready.includes(u)).join(", ")}`);
  const config = readConfig();
  if (!config.team) print("Falta elegir equipo: team list y team use <equipo>, o team new <equipo>");
  if (!flags.check) writeConfig({ ...config, ready, ...flags.diagrams ? { diagrams: flags.diagrams === "yes" ? "auto" : "manual" } : {} });
  process.exitCode = ready.length < uses2.length || !config.team ? 1 : 0;
}
async function installHere() {
  if (!process.stdin.isTTY) throw new UserError("install hace preguntas: ejec\xFAtalo en tu terminal");
  const done = await install(flags.ref, {
    ask: terminal,
    print,
    addOrg,
    login: () => askNetwork(["login"], print),
    setup: (uses2) => {
      flags.use = uses2;
      return setup();
    }
  });
  if (!done) process.exitCode = 1;
}
var stdin = () => readFileSync23(0, "utf8");
function agentCheck(agent) {
  const errors = checkReport(agent ?? "", stdin());
  print(errors.length ? errors.map((e) => `ERROR ${e}`).join("\n") : "v\xE1lido");
  process.exitCode = errors.length ? 1 : 0;
}
var deny = (reason) => reason && JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason } });
var guardToken = ({ tool_input }) => deny([service, variable].some((name2) => tool_input?.command?.includes(name2)) ? "El token de red no se lee desde el agente. Usa las operaciones de network" : "");
var guardCheck = ({ tool_input }) => deny(/cli\.mjs["']? hook check\b/.test(tool_input?.command ?? "") ? "Los bloqueos est\xE1n activos" : "");
var guardCommand = (event) => guardCheck(event) || guardToken(event) || guardModel(event);
function hook(event) {
  if (event === "check") return print("AVISO: los bloqueos no est\xE1n activos. Aprueba los hooks de ops en /hooks");
  const run = { agent: agentHook, stop: costHook, request: requestHook, secrets: guardToken, model: guardModel, command: guardCommand }[event ?? ""];
  if (!run) throw new UserError("Usa hook agent, stop, request, secrets, model, command o check");
  try {
    const answer = run(JSON.parse(stdin()));
    if (answer) print(answer);
  } catch {
  }
}
function cases([verb, ...rest]) {
  if (verb === "list") return listCases(rest);
  if (verb === "show") return showCase(rest[0]);
  if (verb === "review") return review2(rest);
  return saveCase(process.argv.slice(3), stdin);
}
function postmortem([verb, ...rest]) {
  if (verb === "new") return newPostmortem(rest[0]);
  if (verb === "load") return loadPostmortem(rest);
  throw new UserError("Usa postmortem new <caso> o postmortem load <caso o archivo.md> [--check]");
}
function diagrams(mode) {
  if (mode && mode !== "auto" && mode !== "manual") throw new UserError("Usa auto o manual");
  if (mode) writeConfig({ ...readConfig(), diagrams: mode });
  print(`diagramas: ${readConfig().diagrams ?? "auto"}`);
}
function models(agent) {
  const name2 = environment();
  const { alias } = environments[name2];
  if (agent) writeConfig({ ...readConfig(), agent_models: { ...readConfig().agent_models, [name2]: agent === "inherit" ? void 0 : agent } });
  if (agent && agent !== "inherit" && alias && !alias.includes(agent)) print(`AVISO: ${name2} solo acepta un alias al lanzar un agente: ${alias.join(", ")}`);
  print(`modelo de los agentes en ${name2}: ${readConfig().agent_models?.[name2] ?? "el que trae cada agente"}
modelos permitidos: ${loadOrg().data_policy?.allowed_models?.join(", ") ?? "sin lista en data_policy.allowed_models: no se comprueba ninguno"}`);
}
var guardModel = ({ model, tool_input }) => {
  if (!readConfig().org || !/cli\.mjs["']? (evidence|scan|telemetry|code|network|diagnosis|triage)\b/.test(tool_input?.command ?? "")) return "";
  return deny(blockedModel(model ?? process.env.OPS_COPILOT_MODEL, loadOrg(), readConfig().team ? loadTeam() : void 0));
};
function get(path) {
  const value = path?.split(".").reduce((node, key) => node?.[key], loadOrg());
  if (value !== void 0) print(typeof value === "object" ? (0, import_yaml11.stringify)(value).trimEnd() : String(value));
}
try {
  switch (command) {
    case "org":
      org();
      break;
    case "team":
      team();
      break;
    case "validate":
      await validate(action);
      break;
    case "context":
      print((0, import_yaml11.stringify)({ ready_for: readConfig().ready, diagrams: readConfig().diagrams ?? "auto", agent_model: readConfig().agent_models?.[environment()], ...inCodex() && pendingAgents().length ? { agents: "sin instalar o de otra versi\xF3n: haz su trabajo en secuencia y sugiere ejecutar cli agents" } : {}, ...context(loadOrg(), loadTeam(), action) }, { lineWidth: 0 }).trimEnd());
      break;
    case "triage":
      await runTriage();
      break;
    case "evidence":
      print(await evidence(process.argv.slice(3)));
      break;
    case "scan":
      print(await scan(process.argv.slice(3)));
      break;
    case "patterns":
      print(patterns(positionals.slice(1)));
      break;
    case "case":
      print(cases(process.argv.slice(3)));
      break;
    case "diagnosis":
      print(saveDiagnosis(process.argv.slice(3), stdin));
      break;
    case "agent-check":
      agentCheck(action);
      break;
    case "hook":
      hook(action);
      break;
    case "cost":
      print(costCommand(process.argv.slice(3)));
      break;
    case "postmortem":
      print(postmortem(process.argv.slice(3)));
      break;
    case "diagrams":
      diagrams(action);
      break;
    case "models":
      models(action);
      break;
    case "agents":
      ensureAgents(flags.check, print);
      break;
    case "telemetry":
      print(await ask(process.argv.slice(3)));
      break;
    case "code":
      print(await inspect(process.argv.slice(3)));
      break;
    case "install":
      await installHere();
      break;
    case "setup":
      await setup();
      break;
    case "network":
      await askNetwork(process.argv.slice(3), print);
      break;
    case "get":
      get(action);
      break;
    case "modules":
      for (const [kind, options2] of Object.entries(moduleSchemas)) print(`${kind}: ${Object.keys(options2).join(", ")}`);
      break;
    case "migrate":
      migrate();
      break;
    case "session":
      print(flags.json ? JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: `ops: ${greeting()}` } }) : greeting());
      break;
    default:
      throw new UserError(usage);
  }
} catch (error) {
  if (!(error instanceof UserError) && !wrongFlag(error)) throw error;
  fail(error);
  process.exitCode = 1;
}
