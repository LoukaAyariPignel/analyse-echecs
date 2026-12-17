// web/sons.mjs
var ALIAS = {
  "move-self-check": ["move-check", "move-self"],
  "move-opponent-check": ["move-check", "move-opponent", "move-self"],
  "move-check": ["move-self"],
  "move-opponent": ["move-self"],
  "premove": ["move-self"],
  "promote": ["move-self"],
  "castle": ["move-self"],
  "capture": ["move-self"],
  "incorrect": ["illegal"],
  "training-result-good": ["correct"],
  "training-result-ok": ["correct"],
  "training-result-bad": ["incorrect"],
  "brilliant": ["correct"]
};
var have = /* @__PURE__ */ new Set();
try {
  const r = await fetch(new URL("sons/liste.json", import.meta.url), { cache: "no-cache" });
  if (r.ok) have = new Set(await r.json());
} catch {
}
var cache = {};
function soundUrl(name) {
  for (const n of [name, ...ALIAS[name] || []]) if (have.has(n)) return new URL(`sons/${n}.mp3`, import.meta.url).href;
  return null;
}
function playFile(name, volume = 0.7) {
  const url = soundUrl(name);
  if (!url) return false;
  const base = cache[url] || (cache[url] = Object.assign(new Audio(url), { preload: "auto" }));
  const a = base.cloneNode();
  a.volume = volume;
  a.play().catch(() => {
  });
  return true;
}
globalThis.__sons = { playFile, soundUrl };

// web/net.mjs
var N = globalThis.AndroidNet;
if (N) {
  const pending2 = /* @__PURE__ */ new Map();
  let seq = 0;
  globalThis.__netDone = (id, status, body) => {
    const p = pending2.get(id);
    if (!p) return;
    pending2.delete(id);
    if (status <= 0) p.reject(new TypeError("Pas de connexion internet."));
    else p.resolve(new Response(body, { status, headers: { "Content-Type": "application/json" } }));
  };
  const nativeFetch = globalThis.fetch.bind(globalThis);
  globalThis.fetch = (input, init2 = {}) => {
    const url = typeof input === "string" ? input : input.url;
    if (!/^https?:/.test(url) || new URL(url).origin === location.origin) return nativeFetch(input, init2);
    return new Promise((resolve2, reject) => {
      const id = String(++seq);
      pending2.set(id, { resolve: resolve2, reject });
      init2.signal?.addEventListener?.("abort", () => {
        if (pending2.delete(id)) reject(new DOMException("D\xE9lai d\xE9pass\xE9", "AbortError"));
      });
      N.get(id, url);
    });
  };
}

// ../lib/chessjs/chess.js
function rootNode(comment) {
  return comment !== null ? { comment, variations: [] } : { variations: [] };
}
function node(move, suffix, nag, comment, variations) {
  const node2 = { move, variations };
  if (suffix) {
    node2.suffix = suffix;
  }
  if (nag) {
    node2.nag = nag;
  }
  if (comment !== null) {
    node2.comment = comment;
  }
  return node2;
}
function lineToTree(...nodes) {
  const [root, ...rest] = nodes;
  let parent = root;
  for (const child of rest) {
    if (child !== null) {
      parent.variations = [child, ...child.variations];
      child.variations = [];
      parent = child;
    }
  }
  return root;
}
function pgn(headers, game) {
  if (game.marker && game.marker.comment) {
    let node2 = game.root;
    while (true) {
      const next = node2.variations[0];
      if (!next) {
        node2.comment = game.marker.comment;
        break;
      }
      node2 = next;
    }
  }
  return {
    headers,
    root: game.root,
    result: (game.marker && game.marker.result) ?? void 0
  };
}
function peg$subclass(child, parent) {
  function C() {
    this.constructor = child;
  }
  C.prototype = parent.prototype;
  child.prototype = new C();
}
function peg$SyntaxError(message, expected, found, location2) {
  var self = Error.call(this, message);
  if (Object.setPrototypeOf) {
    Object.setPrototypeOf(self, peg$SyntaxError.prototype);
  }
  self.expected = expected;
  self.found = found;
  self.location = location2;
  self.name = "SyntaxError";
  return self;
}
peg$subclass(peg$SyntaxError, Error);
function peg$padEnd(str, targetLength, padString) {
  padString = padString || " ";
  if (str.length > targetLength) {
    return str;
  }
  targetLength -= str.length;
  padString += padString.repeat(targetLength);
  return str + padString.slice(0, targetLength);
}
peg$SyntaxError.prototype.format = function(sources) {
  var str = "Error: " + this.message;
  if (this.location) {
    var src = null;
    var k;
    for (k = 0; k < sources.length; k++) {
      if (sources[k].source === this.location.source) {
        src = sources[k].text.split(/\r\n|\n|\r/g);
        break;
      }
    }
    var s = this.location.start;
    var offset_s = this.location.source && typeof this.location.source.offset === "function" ? this.location.source.offset(s) : s;
    var loc = this.location.source + ":" + offset_s.line + ":" + offset_s.column;
    if (src) {
      var e = this.location.end;
      var filler = peg$padEnd("", offset_s.line.toString().length, " ");
      var line = src[s.line - 1];
      var last = s.line === e.line ? e.column : line.length + 1;
      var hatLen = last - s.column || 1;
      str += "\n --> " + loc + "\n" + filler + " |\n" + offset_s.line + " | " + line + "\n" + filler + " | " + peg$padEnd("", s.column - 1, " ") + peg$padEnd("", hatLen, "^");
    } else {
      str += "\n at " + loc;
    }
  }
  return str;
};
peg$SyntaxError.buildMessage = function(expected, found) {
  var DESCRIBE_EXPECTATION_FNS = {
    literal: function(expectation) {
      return '"' + literalEscape(expectation.text) + '"';
    },
    class: function(expectation) {
      var escapedParts = expectation.parts.map(function(part) {
        return Array.isArray(part) ? classEscape(part[0]) + "-" + classEscape(part[1]) : classEscape(part);
      });
      return "[" + (expectation.inverted ? "^" : "") + escapedParts.join("") + "]";
    },
    any: function() {
      return "any character";
    },
    end: function() {
      return "end of input";
    },
    other: function(expectation) {
      return expectation.description;
    }
  };
  function hex(ch) {
    return ch.charCodeAt(0).toString(16).toUpperCase();
  }
  function literalEscape(s) {
    return s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\0/g, "\\0").replace(/\t/g, "\\t").replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/[\x00-\x0F]/g, function(ch) {
      return "\\x0" + hex(ch);
    }).replace(/[\x10-\x1F\x7F-\x9F]/g, function(ch) {
      return "\\x" + hex(ch);
    });
  }
  function classEscape(s) {
    return s.replace(/\\/g, "\\\\").replace(/\]/g, "\\]").replace(/\^/g, "\\^").replace(/-/g, "\\-").replace(/\0/g, "\\0").replace(/\t/g, "\\t").replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/[\x00-\x0F]/g, function(ch) {
      return "\\x0" + hex(ch);
    }).replace(/[\x10-\x1F\x7F-\x9F]/g, function(ch) {
      return "\\x" + hex(ch);
    });
  }
  function describeExpectation(expectation) {
    return DESCRIBE_EXPECTATION_FNS[expectation.type](expectation);
  }
  function describeExpected(expected2) {
    var descriptions = expected2.map(describeExpectation);
    var i, j;
    descriptions.sort();
    if (descriptions.length > 0) {
      for (i = 1, j = 1; i < descriptions.length; i++) {
        if (descriptions[i - 1] !== descriptions[i]) {
          descriptions[j] = descriptions[i];
          j++;
        }
      }
      descriptions.length = j;
    }
    switch (descriptions.length) {
      case 1:
        return descriptions[0];
      case 2:
        return descriptions[0] + " or " + descriptions[1];
      default:
        return descriptions.slice(0, -1).join(", ") + ", or " + descriptions[descriptions.length - 1];
    }
  }
  function describeFound(found2) {
    return found2 ? '"' + literalEscape(found2) + '"' : "end of input";
  }
  return "Expected " + describeExpected(expected) + " but " + describeFound(found) + " found.";
};
function peg$parse(input, options) {
  options = options !== void 0 ? options : {};
  var peg$FAILED = {};
  var peg$source = options.grammarSource;
  var peg$startRuleFunctions = { pgn: peg$parsepgn };
  var peg$startRuleFunction = peg$parsepgn;
  var peg$c0 = "[";
  var peg$c1 = '"';
  var peg$c2 = "]";
  var peg$c3 = ".";
  var peg$c4 = "O-O-O";
  var peg$c5 = "O-O";
  var peg$c6 = "0-0-0";
  var peg$c7 = "0-0";
  var peg$c8 = "$";
  var peg$c9 = "{";
  var peg$c10 = "}";
  var peg$c11 = ";";
  var peg$c12 = "(";
  var peg$c13 = ")";
  var peg$c14 = "1-0";
  var peg$c15 = "0-1";
  var peg$c16 = "1/2-1/2";
  var peg$c17 = "*";
  var peg$r0 = /^[a-zA-Z]/;
  var peg$r1 = /^[^"]/;
  var peg$r2 = /^[0-9]/;
  var peg$r3 = /^[.]/;
  var peg$r4 = /^[a-zA-Z1-8\-=]/;
  var peg$r5 = /^[+#]/;
  var peg$r6 = /^[!?]/;
  var peg$r7 = /^[^}]/;
  var peg$r8 = /^[^\r\n]/;
  var peg$r9 = /^[ \t\r\n]/;
  var peg$e0 = peg$otherExpectation("tag pair");
  var peg$e1 = peg$literalExpectation("[", false);
  var peg$e2 = peg$literalExpectation('"', false);
  var peg$e3 = peg$literalExpectation("]", false);
  var peg$e4 = peg$otherExpectation("tag name");
  var peg$e5 = peg$classExpectation([["a", "z"], ["A", "Z"]], false, false);
  var peg$e6 = peg$otherExpectation("tag value");
  var peg$e7 = peg$classExpectation(['"'], true, false);
  var peg$e8 = peg$otherExpectation("move number");
  var peg$e9 = peg$classExpectation([["0", "9"]], false, false);
  var peg$e10 = peg$literalExpectation(".", false);
  var peg$e11 = peg$classExpectation(["."], false, false);
  var peg$e12 = peg$otherExpectation("standard algebraic notation");
  var peg$e13 = peg$literalExpectation("O-O-O", false);
  var peg$e14 = peg$literalExpectation("O-O", false);
  var peg$e15 = peg$literalExpectation("0-0-0", false);
  var peg$e16 = peg$literalExpectation("0-0", false);
  var peg$e17 = peg$classExpectation([["a", "z"], ["A", "Z"], ["1", "8"], "-", "="], false, false);
  var peg$e18 = peg$classExpectation(["+", "#"], false, false);
  var peg$e19 = peg$otherExpectation("suffix annotation");
  var peg$e20 = peg$classExpectation(["!", "?"], false, false);
  var peg$e21 = peg$otherExpectation("NAG");
  var peg$e22 = peg$literalExpectation("$", false);
  var peg$e23 = peg$otherExpectation("brace comment");
  var peg$e24 = peg$literalExpectation("{", false);
  var peg$e25 = peg$classExpectation(["}"], true, false);
  var peg$e26 = peg$literalExpectation("}", false);
  var peg$e27 = peg$otherExpectation("rest of line comment");
  var peg$e28 = peg$literalExpectation(";", false);
  var peg$e29 = peg$classExpectation(["\r", "\n"], true, false);
  var peg$e30 = peg$otherExpectation("variation");
  var peg$e31 = peg$literalExpectation("(", false);
  var peg$e32 = peg$literalExpectation(")", false);
  var peg$e33 = peg$otherExpectation("game termination marker");
  var peg$e34 = peg$literalExpectation("1-0", false);
  var peg$e35 = peg$literalExpectation("0-1", false);
  var peg$e36 = peg$literalExpectation("1/2-1/2", false);
  var peg$e37 = peg$literalExpectation("*", false);
  var peg$e38 = peg$otherExpectation("whitespace");
  var peg$e39 = peg$classExpectation([" ", "	", "\r", "\n"], false, false);
  var peg$f0 = function(headers, game) {
    return pgn(headers, game);
  };
  var peg$f1 = function(tagPairs) {
    return Object.fromEntries(tagPairs);
  };
  var peg$f2 = function(tagName, tagValue) {
    return [tagName, tagValue];
  };
  var peg$f3 = function(root, marker) {
    return { root, marker };
  };
  var peg$f4 = function(comment, moves) {
    return lineToTree(rootNode(comment), ...moves.flat());
  };
  var peg$f5 = function(san, suffix, nag, comment, variations) {
    return node(san, suffix, nag, comment, variations);
  };
  var peg$f6 = function(nag) {
    return nag;
  };
  var peg$f7 = function(comment) {
    return comment.replace(/[\r\n]+/g, " ");
  };
  var peg$f8 = function(comment) {
    return comment.trim();
  };
  var peg$f9 = function(line) {
    return line;
  };
  var peg$f10 = function(result, comment) {
    return { result, comment };
  };
  var peg$currPos = options.peg$currPos | 0;
  var peg$posDetailsCache = [{ line: 1, column: 1 }];
  var peg$maxFailPos = peg$currPos;
  var peg$maxFailExpected = options.peg$maxFailExpected || [];
  var peg$silentFails = options.peg$silentFails | 0;
  var peg$result;
  if (options.startRule) {
    if (!(options.startRule in peg$startRuleFunctions)) {
      throw new Error(`Can't start parsing from rule "` + options.startRule + '".');
    }
    peg$startRuleFunction = peg$startRuleFunctions[options.startRule];
  }
  function peg$literalExpectation(text, ignoreCase) {
    return { type: "literal", text, ignoreCase };
  }
  function peg$classExpectation(parts, inverted, ignoreCase) {
    return { type: "class", parts, inverted, ignoreCase };
  }
  function peg$endExpectation() {
    return { type: "end" };
  }
  function peg$otherExpectation(description) {
    return { type: "other", description };
  }
  function peg$computePosDetails(pos) {
    var details = peg$posDetailsCache[pos];
    var p;
    if (details) {
      return details;
    } else {
      if (pos >= peg$posDetailsCache.length) {
        p = peg$posDetailsCache.length - 1;
      } else {
        p = pos;
        while (!peg$posDetailsCache[--p]) {
        }
      }
      details = peg$posDetailsCache[p];
      details = {
        line: details.line,
        column: details.column
      };
      while (p < pos) {
        if (input.charCodeAt(p) === 10) {
          details.line++;
          details.column = 1;
        } else {
          details.column++;
        }
        p++;
      }
      peg$posDetailsCache[pos] = details;
      return details;
    }
  }
  function peg$computeLocation(startPos, endPos, offset) {
    var startPosDetails = peg$computePosDetails(startPos);
    var endPosDetails = peg$computePosDetails(endPos);
    var res = {
      source: peg$source,
      start: {
        offset: startPos,
        line: startPosDetails.line,
        column: startPosDetails.column
      },
      end: {
        offset: endPos,
        line: endPosDetails.line,
        column: endPosDetails.column
      }
    };
    return res;
  }
  function peg$fail(expected) {
    if (peg$currPos < peg$maxFailPos) {
      return;
    }
    if (peg$currPos > peg$maxFailPos) {
      peg$maxFailPos = peg$currPos;
      peg$maxFailExpected = [];
    }
    peg$maxFailExpected.push(expected);
  }
  function peg$buildStructuredError(expected, found, location2) {
    return new peg$SyntaxError(
      peg$SyntaxError.buildMessage(expected, found),
      expected,
      found,
      location2
    );
  }
  function peg$parsepgn() {
    var s0, s1, s2;
    s0 = peg$currPos;
    s1 = peg$parsetagPairSection();
    s2 = peg$parsemoveTextSection();
    s0 = peg$f0(s1, s2);
    return s0;
  }
  function peg$parsetagPairSection() {
    var s0, s1, s2;
    s0 = peg$currPos;
    s1 = [];
    s2 = peg$parsetagPair();
    while (s2 !== peg$FAILED) {
      s1.push(s2);
      s2 = peg$parsetagPair();
    }
    s2 = peg$parse_();
    s0 = peg$f1(s1);
    return s0;
  }
  function peg$parsetagPair() {
    var s0, s2, s4, s6, s7, s8, s10;
    peg$silentFails++;
    s0 = peg$currPos;
    peg$parse_();
    if (input.charCodeAt(peg$currPos) === 91) {
      s2 = peg$c0;
      peg$currPos++;
    } else {
      s2 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e1);
      }
    }
    if (s2 !== peg$FAILED) {
      peg$parse_();
      s4 = peg$parsetagName();
      if (s4 !== peg$FAILED) {
        peg$parse_();
        if (input.charCodeAt(peg$currPos) === 34) {
          s6 = peg$c1;
          peg$currPos++;
        } else {
          s6 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e2);
          }
        }
        if (s6 !== peg$FAILED) {
          s7 = peg$parsetagValue();
          if (input.charCodeAt(peg$currPos) === 34) {
            s8 = peg$c1;
            peg$currPos++;
          } else {
            s8 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$e2);
            }
          }
          if (s8 !== peg$FAILED) {
            peg$parse_();
            if (input.charCodeAt(peg$currPos) === 93) {
              s10 = peg$c2;
              peg$currPos++;
            } else {
              s10 = peg$FAILED;
              if (peg$silentFails === 0) {
                peg$fail(peg$e3);
              }
            }
            if (s10 !== peg$FAILED) {
              s0 = peg$f2(s4, s7);
            } else {
              peg$currPos = s0;
              s0 = peg$FAILED;
            }
          } else {
            peg$currPos = s0;
            s0 = peg$FAILED;
          }
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }
      } else {
        peg$currPos = s0;
        s0 = peg$FAILED;
      }
    } else {
      peg$currPos = s0;
      s0 = peg$FAILED;
    }
    peg$silentFails--;
    if (s0 === peg$FAILED) {
      if (peg$silentFails === 0) {
        peg$fail(peg$e0);
      }
    }
    return s0;
  }
  function peg$parsetagName() {
    var s0, s1, s2;
    peg$silentFails++;
    s0 = peg$currPos;
    s1 = [];
    s2 = input.charAt(peg$currPos);
    if (peg$r0.test(s2)) {
      peg$currPos++;
    } else {
      s2 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e5);
      }
    }
    if (s2 !== peg$FAILED) {
      while (s2 !== peg$FAILED) {
        s1.push(s2);
        s2 = input.charAt(peg$currPos);
        if (peg$r0.test(s2)) {
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e5);
          }
        }
      }
    } else {
      s1 = peg$FAILED;
    }
    if (s1 !== peg$FAILED) {
      s0 = input.substring(s0, peg$currPos);
    } else {
      s0 = s1;
    }
    peg$silentFails--;
    if (s0 === peg$FAILED) {
      s1 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e4);
      }
    }
    return s0;
  }
  function peg$parsetagValue() {
    var s0, s1, s2;
    peg$silentFails++;
    s0 = peg$currPos;
    s1 = [];
    s2 = input.charAt(peg$currPos);
    if (peg$r1.test(s2)) {
      peg$currPos++;
    } else {
      s2 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e7);
      }
    }
    while (s2 !== peg$FAILED) {
      s1.push(s2);
      s2 = input.charAt(peg$currPos);
      if (peg$r1.test(s2)) {
        peg$currPos++;
      } else {
        s2 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e7);
        }
      }
    }
    s0 = input.substring(s0, peg$currPos);
    peg$silentFails--;
    s1 = peg$FAILED;
    if (peg$silentFails === 0) {
      peg$fail(peg$e6);
    }
    return s0;
  }
  function peg$parsemoveTextSection() {
    var s0, s1, s3;
    s0 = peg$currPos;
    s1 = peg$parseline();
    peg$parse_();
    s3 = peg$parsegameTerminationMarker();
    if (s3 === peg$FAILED) {
      s3 = null;
    }
    peg$parse_();
    s0 = peg$f3(s1, s3);
    return s0;
  }
  function peg$parseline() {
    var s0, s1, s2, s3;
    s0 = peg$currPos;
    s1 = peg$parsecomment();
    if (s1 === peg$FAILED) {
      s1 = null;
    }
    s2 = [];
    s3 = peg$parsemove();
    while (s3 !== peg$FAILED) {
      s2.push(s3);
      s3 = peg$parsemove();
    }
    s0 = peg$f4(s1, s2);
    return s0;
  }
  function peg$parsemove() {
    var s0, s4, s5, s6, s7, s8, s9, s10;
    s0 = peg$currPos;
    peg$parse_();
    peg$parsemoveNumber();
    peg$parse_();
    s4 = peg$parsesan();
    if (s4 !== peg$FAILED) {
      s5 = peg$parsesuffixAnnotation();
      if (s5 === peg$FAILED) {
        s5 = null;
      }
      s6 = [];
      s7 = peg$parsenag();
      while (s7 !== peg$FAILED) {
        s6.push(s7);
        s7 = peg$parsenag();
      }
      s7 = peg$parse_();
      s8 = peg$parsecomment();
      if (s8 === peg$FAILED) {
        s8 = null;
      }
      s9 = [];
      s10 = peg$parsevariation();
      while (s10 !== peg$FAILED) {
        s9.push(s10);
        s10 = peg$parsevariation();
      }
      s0 = peg$f5(s4, s5, s6, s8, s9);
    } else {
      peg$currPos = s0;
      s0 = peg$FAILED;
    }
    return s0;
  }
  function peg$parsemoveNumber() {
    var s0, s1, s2, s3, s4, s5;
    peg$silentFails++;
    s0 = peg$currPos;
    s1 = [];
    s2 = input.charAt(peg$currPos);
    if (peg$r2.test(s2)) {
      peg$currPos++;
    } else {
      s2 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e9);
      }
    }
    while (s2 !== peg$FAILED) {
      s1.push(s2);
      s2 = input.charAt(peg$currPos);
      if (peg$r2.test(s2)) {
        peg$currPos++;
      } else {
        s2 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e9);
        }
      }
    }
    if (input.charCodeAt(peg$currPos) === 46) {
      s2 = peg$c3;
      peg$currPos++;
    } else {
      s2 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e10);
      }
    }
    if (s2 !== peg$FAILED) {
      s3 = peg$parse_();
      s4 = [];
      s5 = input.charAt(peg$currPos);
      if (peg$r3.test(s5)) {
        peg$currPos++;
      } else {
        s5 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e11);
        }
      }
      while (s5 !== peg$FAILED) {
        s4.push(s5);
        s5 = input.charAt(peg$currPos);
        if (peg$r3.test(s5)) {
          peg$currPos++;
        } else {
          s5 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e11);
          }
        }
      }
      s1 = [s1, s2, s3, s4];
      s0 = s1;
    } else {
      peg$currPos = s0;
      s0 = peg$FAILED;
    }
    peg$silentFails--;
    if (s0 === peg$FAILED) {
      s1 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e8);
      }
    }
    return s0;
  }
  function peg$parsesan() {
    var s0, s1, s2, s3, s4, s5;
    peg$silentFails++;
    s0 = peg$currPos;
    s1 = peg$currPos;
    if (input.substr(peg$currPos, 5) === peg$c4) {
      s2 = peg$c4;
      peg$currPos += 5;
    } else {
      s2 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e13);
      }
    }
    if (s2 === peg$FAILED) {
      if (input.substr(peg$currPos, 3) === peg$c5) {
        s2 = peg$c5;
        peg$currPos += 3;
      } else {
        s2 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e14);
        }
      }
      if (s2 === peg$FAILED) {
        if (input.substr(peg$currPos, 5) === peg$c6) {
          s2 = peg$c6;
          peg$currPos += 5;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e15);
          }
        }
        if (s2 === peg$FAILED) {
          if (input.substr(peg$currPos, 3) === peg$c7) {
            s2 = peg$c7;
            peg$currPos += 3;
          } else {
            s2 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$e16);
            }
          }
          if (s2 === peg$FAILED) {
            s2 = peg$currPos;
            s3 = input.charAt(peg$currPos);
            if (peg$r0.test(s3)) {
              peg$currPos++;
            } else {
              s3 = peg$FAILED;
              if (peg$silentFails === 0) {
                peg$fail(peg$e5);
              }
            }
            if (s3 !== peg$FAILED) {
              s4 = [];
              s5 = input.charAt(peg$currPos);
              if (peg$r4.test(s5)) {
                peg$currPos++;
              } else {
                s5 = peg$FAILED;
                if (peg$silentFails === 0) {
                  peg$fail(peg$e17);
                }
              }
              if (s5 !== peg$FAILED) {
                while (s5 !== peg$FAILED) {
                  s4.push(s5);
                  s5 = input.charAt(peg$currPos);
                  if (peg$r4.test(s5)) {
                    peg$currPos++;
                  } else {
                    s5 = peg$FAILED;
                    if (peg$silentFails === 0) {
                      peg$fail(peg$e17);
                    }
                  }
                }
              } else {
                s4 = peg$FAILED;
              }
              if (s4 !== peg$FAILED) {
                s3 = [s3, s4];
                s2 = s3;
              } else {
                peg$currPos = s2;
                s2 = peg$FAILED;
              }
            } else {
              peg$currPos = s2;
              s2 = peg$FAILED;
            }
          }
        }
      }
    }
    if (s2 !== peg$FAILED) {
      s3 = input.charAt(peg$currPos);
      if (peg$r5.test(s3)) {
        peg$currPos++;
      } else {
        s3 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e18);
        }
      }
      if (s3 === peg$FAILED) {
        s3 = null;
      }
      s2 = [s2, s3];
      s1 = s2;
    } else {
      peg$currPos = s1;
      s1 = peg$FAILED;
    }
    if (s1 !== peg$FAILED) {
      s0 = input.substring(s0, peg$currPos);
    } else {
      s0 = s1;
    }
    peg$silentFails--;
    if (s0 === peg$FAILED) {
      s1 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e12);
      }
    }
    return s0;
  }
  function peg$parsesuffixAnnotation() {
    var s0, s1, s2;
    peg$silentFails++;
    s0 = peg$currPos;
    s1 = [];
    s2 = input.charAt(peg$currPos);
    if (peg$r6.test(s2)) {
      peg$currPos++;
    } else {
      s2 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e20);
      }
    }
    while (s2 !== peg$FAILED) {
      s1.push(s2);
      if (s1.length >= 2) {
        s2 = peg$FAILED;
      } else {
        s2 = input.charAt(peg$currPos);
        if (peg$r6.test(s2)) {
          peg$currPos++;
        } else {
          s2 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e20);
          }
        }
      }
    }
    if (s1.length < 1) {
      peg$currPos = s0;
      s0 = peg$FAILED;
    } else {
      s0 = s1;
    }
    peg$silentFails--;
    if (s0 === peg$FAILED) {
      s1 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e19);
      }
    }
    return s0;
  }
  function peg$parsenag() {
    var s0, s2, s3, s4, s5;
    peg$silentFails++;
    s0 = peg$currPos;
    peg$parse_();
    if (input.charCodeAt(peg$currPos) === 36) {
      s2 = peg$c8;
      peg$currPos++;
    } else {
      s2 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e22);
      }
    }
    if (s2 !== peg$FAILED) {
      s3 = peg$currPos;
      s4 = [];
      s5 = input.charAt(peg$currPos);
      if (peg$r2.test(s5)) {
        peg$currPos++;
      } else {
        s5 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e9);
        }
      }
      if (s5 !== peg$FAILED) {
        while (s5 !== peg$FAILED) {
          s4.push(s5);
          s5 = input.charAt(peg$currPos);
          if (peg$r2.test(s5)) {
            peg$currPos++;
          } else {
            s5 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$e9);
            }
          }
        }
      } else {
        s4 = peg$FAILED;
      }
      if (s4 !== peg$FAILED) {
        s3 = input.substring(s3, peg$currPos);
      } else {
        s3 = s4;
      }
      if (s3 !== peg$FAILED) {
        s0 = peg$f6(s3);
      } else {
        peg$currPos = s0;
        s0 = peg$FAILED;
      }
    } else {
      peg$currPos = s0;
      s0 = peg$FAILED;
    }
    peg$silentFails--;
    if (s0 === peg$FAILED) {
      if (peg$silentFails === 0) {
        peg$fail(peg$e21);
      }
    }
    return s0;
  }
  function peg$parsecomment() {
    var s0;
    s0 = peg$parsebraceComment();
    if (s0 === peg$FAILED) {
      s0 = peg$parserestOfLineComment();
    }
    return s0;
  }
  function peg$parsebraceComment() {
    var s0, s1, s2, s3, s4;
    peg$silentFails++;
    s0 = peg$currPos;
    if (input.charCodeAt(peg$currPos) === 123) {
      s1 = peg$c9;
      peg$currPos++;
    } else {
      s1 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e24);
      }
    }
    if (s1 !== peg$FAILED) {
      s2 = peg$currPos;
      s3 = [];
      s4 = input.charAt(peg$currPos);
      if (peg$r7.test(s4)) {
        peg$currPos++;
      } else {
        s4 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e25);
        }
      }
      while (s4 !== peg$FAILED) {
        s3.push(s4);
        s4 = input.charAt(peg$currPos);
        if (peg$r7.test(s4)) {
          peg$currPos++;
        } else {
          s4 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e25);
          }
        }
      }
      s2 = input.substring(s2, peg$currPos);
      if (input.charCodeAt(peg$currPos) === 125) {
        s3 = peg$c10;
        peg$currPos++;
      } else {
        s3 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e26);
        }
      }
      if (s3 !== peg$FAILED) {
        s0 = peg$f7(s2);
      } else {
        peg$currPos = s0;
        s0 = peg$FAILED;
      }
    } else {
      peg$currPos = s0;
      s0 = peg$FAILED;
    }
    peg$silentFails--;
    if (s0 === peg$FAILED) {
      s1 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e23);
      }
    }
    return s0;
  }
  function peg$parserestOfLineComment() {
    var s0, s1, s2, s3, s4;
    peg$silentFails++;
    s0 = peg$currPos;
    if (input.charCodeAt(peg$currPos) === 59) {
      s1 = peg$c11;
      peg$currPos++;
    } else {
      s1 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e28);
      }
    }
    if (s1 !== peg$FAILED) {
      s2 = peg$currPos;
      s3 = [];
      s4 = input.charAt(peg$currPos);
      if (peg$r8.test(s4)) {
        peg$currPos++;
      } else {
        s4 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e29);
        }
      }
      while (s4 !== peg$FAILED) {
        s3.push(s4);
        s4 = input.charAt(peg$currPos);
        if (peg$r8.test(s4)) {
          peg$currPos++;
        } else {
          s4 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e29);
          }
        }
      }
      s2 = input.substring(s2, peg$currPos);
      s0 = peg$f8(s2);
    } else {
      peg$currPos = s0;
      s0 = peg$FAILED;
    }
    peg$silentFails--;
    if (s0 === peg$FAILED) {
      s1 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e27);
      }
    }
    return s0;
  }
  function peg$parsevariation() {
    var s0, s2, s3, s5;
    peg$silentFails++;
    s0 = peg$currPos;
    peg$parse_();
    if (input.charCodeAt(peg$currPos) === 40) {
      s2 = peg$c12;
      peg$currPos++;
    } else {
      s2 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e31);
      }
    }
    if (s2 !== peg$FAILED) {
      s3 = peg$parseline();
      if (s3 !== peg$FAILED) {
        peg$parse_();
        if (input.charCodeAt(peg$currPos) === 41) {
          s5 = peg$c13;
          peg$currPos++;
        } else {
          s5 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e32);
          }
        }
        if (s5 !== peg$FAILED) {
          s0 = peg$f9(s3);
        } else {
          peg$currPos = s0;
          s0 = peg$FAILED;
        }
      } else {
        peg$currPos = s0;
        s0 = peg$FAILED;
      }
    } else {
      peg$currPos = s0;
      s0 = peg$FAILED;
    }
    peg$silentFails--;
    if (s0 === peg$FAILED) {
      if (peg$silentFails === 0) {
        peg$fail(peg$e30);
      }
    }
    return s0;
  }
  function peg$parsegameTerminationMarker() {
    var s0, s1, s3;
    peg$silentFails++;
    s0 = peg$currPos;
    if (input.substr(peg$currPos, 3) === peg$c14) {
      s1 = peg$c14;
      peg$currPos += 3;
    } else {
      s1 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e34);
      }
    }
    if (s1 === peg$FAILED) {
      if (input.substr(peg$currPos, 3) === peg$c15) {
        s1 = peg$c15;
        peg$currPos += 3;
      } else {
        s1 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e35);
        }
      }
      if (s1 === peg$FAILED) {
        if (input.substr(peg$currPos, 7) === peg$c16) {
          s1 = peg$c16;
          peg$currPos += 7;
        } else {
          s1 = peg$FAILED;
          if (peg$silentFails === 0) {
            peg$fail(peg$e36);
          }
        }
        if (s1 === peg$FAILED) {
          if (input.charCodeAt(peg$currPos) === 42) {
            s1 = peg$c17;
            peg$currPos++;
          } else {
            s1 = peg$FAILED;
            if (peg$silentFails === 0) {
              peg$fail(peg$e37);
            }
          }
        }
      }
    }
    if (s1 !== peg$FAILED) {
      peg$parse_();
      s3 = peg$parsecomment();
      if (s3 === peg$FAILED) {
        s3 = null;
      }
      s0 = peg$f10(s1, s3);
    } else {
      peg$currPos = s0;
      s0 = peg$FAILED;
    }
    peg$silentFails--;
    if (s0 === peg$FAILED) {
      s1 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e33);
      }
    }
    return s0;
  }
  function peg$parse_() {
    var s0, s1;
    peg$silentFails++;
    s0 = [];
    s1 = input.charAt(peg$currPos);
    if (peg$r9.test(s1)) {
      peg$currPos++;
    } else {
      s1 = peg$FAILED;
      if (peg$silentFails === 0) {
        peg$fail(peg$e39);
      }
    }
    while (s1 !== peg$FAILED) {
      s0.push(s1);
      s1 = input.charAt(peg$currPos);
      if (peg$r9.test(s1)) {
        peg$currPos++;
      } else {
        s1 = peg$FAILED;
        if (peg$silentFails === 0) {
          peg$fail(peg$e39);
        }
      }
    }
    peg$silentFails--;
    s1 = peg$FAILED;
    if (peg$silentFails === 0) {
      peg$fail(peg$e38);
    }
    return s0;
  }
  peg$result = peg$startRuleFunction();
  if (options.peg$library) {
    return (
      /** @type {any} */
      {
        peg$result,
        peg$currPos,
        peg$FAILED,
        peg$maxFailExpected,
        peg$maxFailPos
      }
    );
  }
  if (peg$result !== peg$FAILED && peg$currPos === input.length) {
    return peg$result;
  } else {
    if (peg$result !== peg$FAILED && peg$currPos < input.length) {
      peg$fail(peg$endExpectation());
    }
    throw peg$buildStructuredError(
      peg$maxFailExpected,
      peg$maxFailPos < input.length ? input.charAt(peg$maxFailPos) : null,
      peg$maxFailPos < input.length ? peg$computeLocation(peg$maxFailPos, peg$maxFailPos + 1) : peg$computeLocation(peg$maxFailPos, peg$maxFailPos)
    );
  }
}
var MASK64 = 0xffffffffffffffffn;
function rotl(x, k) {
  return (x << k | x >> 64n - k) & 0xffffffffffffffffn;
}
function wrappingMul(x, y) {
  return x * y & MASK64;
}
function xoroshiro128(state) {
  return function() {
    let s0 = BigInt(state & MASK64);
    let s1 = BigInt(state >> 64n & MASK64);
    const result = wrappingMul(rotl(wrappingMul(s0, 5n), 7n), 9n);
    s1 ^= s0;
    s0 = (rotl(s0, 24n) ^ s1 ^ s1 << 16n) & MASK64;
    s1 = rotl(s1, 37n);
    state = s1 << 64n | s0;
    return result;
  };
}
var rand = xoroshiro128(0xa187eb39cdcaed8f31c4b365b102e01en);
var PIECE_KEYS = Array.from({ length: 2 }, () => Array.from({ length: 6 }, () => Array.from({ length: 128 }, () => rand())));
var EP_KEYS = Array.from({ length: 8 }, () => rand());
var CASTLING_KEYS = Array.from({ length: 16 }, () => rand());
var SIDE_KEY = rand();
var WHITE = "w";
var BLACK = "b";
var PAWN = "p";
var KNIGHT = "n";
var BISHOP = "b";
var ROOK = "r";
var QUEEN = "q";
var KING = "k";
var DEFAULT_POSITION = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
var Move = class {
  color;
  from;
  to;
  piece;
  captured;
  promotion;
  /**
   * @deprecated This field is deprecated and will be removed in version 2.0.0.
   * Please use move descriptor functions instead: `isCapture`, `isPromotion`,
   * `isEnPassant`, `isKingsideCastle`, `isQueensideCastle`, `isCastle`, and
   * `isBigPawn`
   */
  flags;
  san;
  lan;
  before;
  after;
  constructor(chess, internal) {
    const { color, piece, from, to, flags, captured, promotion } = internal;
    const fromAlgebraic = algebraic(from);
    const toAlgebraic = algebraic(to);
    this.color = color;
    this.piece = piece;
    this.from = fromAlgebraic;
    this.to = toAlgebraic;
    this.san = chess["_moveToSan"](internal, chess["_moves"]({ legal: true }));
    this.lan = fromAlgebraic + toAlgebraic;
    this.before = chess.fen();
    chess["_makeMove"](internal);
    this.after = chess.fen();
    chess["_undoMove"]();
    this.flags = "";
    for (const flag in BITS) {
      if (BITS[flag] & flags) {
        this.flags += FLAGS[flag];
      }
    }
    if (captured) {
      this.captured = captured;
    }
    if (promotion) {
      this.promotion = promotion;
      this.lan += promotion;
    }
  }
  isCapture() {
    return this.flags.indexOf(FLAGS["CAPTURE"]) > -1;
  }
  isPromotion() {
    return this.flags.indexOf(FLAGS["PROMOTION"]) > -1;
  }
  isEnPassant() {
    return this.flags.indexOf(FLAGS["EP_CAPTURE"]) > -1;
  }
  isKingsideCastle() {
    return this.flags.indexOf(FLAGS["KSIDE_CASTLE"]) > -1;
  }
  isQueensideCastle() {
    return this.flags.indexOf(FLAGS["QSIDE_CASTLE"]) > -1;
  }
  isBigPawn() {
    return this.flags.indexOf(FLAGS["BIG_PAWN"]) > -1;
  }
};
var EMPTY = -1;
var FLAGS = {
  NORMAL: "n",
  CAPTURE: "c",
  BIG_PAWN: "b",
  EP_CAPTURE: "e",
  PROMOTION: "p",
  KSIDE_CASTLE: "k",
  QSIDE_CASTLE: "q",
  NULL_MOVE: "-"
};
var BITS = {
  NORMAL: 1,
  CAPTURE: 2,
  BIG_PAWN: 4,
  EP_CAPTURE: 8,
  PROMOTION: 16,
  KSIDE_CASTLE: 32,
  QSIDE_CASTLE: 64,
  NULL_MOVE: 128
};
var SEVEN_TAG_ROSTER = {
  Event: "?",
  Site: "?",
  Date: "????.??.??",
  Round: "?",
  White: "?",
  Black: "?",
  Result: "*"
};
var SUPLEMENTAL_TAGS = {
  WhiteTitle: null,
  BlackTitle: null,
  WhiteElo: null,
  BlackElo: null,
  WhiteUSCF: null,
  BlackUSCF: null,
  WhiteNA: null,
  BlackNA: null,
  WhiteType: null,
  BlackType: null,
  EventDate: null,
  EventSponsor: null,
  Section: null,
  Stage: null,
  Board: null,
  Opening: null,
  Variation: null,
  SubVariation: null,
  ECO: null,
  NIC: null,
  Time: null,
  UTCTime: null,
  UTCDate: null,
  TimeControl: null,
  SetUp: null,
  FEN: null,
  Termination: null,
  Annotator: null,
  Mode: null,
  PlyCount: null
};
var HEADER_TEMPLATE = {
  ...SEVEN_TAG_ROSTER,
  ...SUPLEMENTAL_TAGS
};
var Ox88 = {
  a8: 0,
  b8: 1,
  c8: 2,
  d8: 3,
  e8: 4,
  f8: 5,
  g8: 6,
  h8: 7,
  a7: 16,
  b7: 17,
  c7: 18,
  d7: 19,
  e7: 20,
  f7: 21,
  g7: 22,
  h7: 23,
  a6: 32,
  b6: 33,
  c6: 34,
  d6: 35,
  e6: 36,
  f6: 37,
  g6: 38,
  h6: 39,
  a5: 48,
  b5: 49,
  c5: 50,
  d5: 51,
  e5: 52,
  f5: 53,
  g5: 54,
  h5: 55,
  a4: 64,
  b4: 65,
  c4: 66,
  d4: 67,
  e4: 68,
  f4: 69,
  g4: 70,
  h4: 71,
  a3: 80,
  b3: 81,
  c3: 82,
  d3: 83,
  e3: 84,
  f3: 85,
  g3: 86,
  h3: 87,
  a2: 96,
  b2: 97,
  c2: 98,
  d2: 99,
  e2: 100,
  f2: 101,
  g2: 102,
  h2: 103,
  a1: 112,
  b1: 113,
  c1: 114,
  d1: 115,
  e1: 116,
  f1: 117,
  g1: 118,
  h1: 119
};
var PAWN_OFFSETS = {
  b: [16, 32, 17, 15],
  w: [-16, -32, -17, -15]
};
var PIECE_OFFSETS = {
  n: [-18, -33, -31, -14, 18, 33, 31, 14],
  b: [-17, -15, 17, 15],
  r: [-16, 1, 16, -1],
  q: [-17, -16, -15, 1, 17, 16, 15, -1],
  k: [-17, -16, -15, 1, 17, 16, 15, -1]
};
var ATTACKS = [
  20,
  0,
  0,
  0,
  0,
  0,
  0,
  24,
  0,
  0,
  0,
  0,
  0,
  0,
  20,
  0,
  0,
  20,
  0,
  0,
  0,
  0,
  0,
  24,
  0,
  0,
  0,
  0,
  0,
  20,
  0,
  0,
  0,
  0,
  20,
  0,
  0,
  0,
  0,
  24,
  0,
  0,
  0,
  0,
  20,
  0,
  0,
  0,
  0,
  0,
  0,
  20,
  0,
  0,
  0,
  24,
  0,
  0,
  0,
  20,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  20,
  0,
  0,
  24,
  0,
  0,
  20,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  20,
  2,
  24,
  2,
  20,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  2,
  53,
  56,
  53,
  2,
  0,
  0,
  0,
  0,
  0,
  0,
  24,
  24,
  24,
  24,
  24,
  24,
  56,
  0,
  56,
  24,
  24,
  24,
  24,
  24,
  24,
  0,
  0,
  0,
  0,
  0,
  0,
  2,
  53,
  56,
  53,
  2,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  20,
  2,
  24,
  2,
  20,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  20,
  0,
  0,
  24,
  0,
  0,
  20,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  20,
  0,
  0,
  0,
  24,
  0,
  0,
  0,
  20,
  0,
  0,
  0,
  0,
  0,
  0,
  20,
  0,
  0,
  0,
  0,
  24,
  0,
  0,
  0,
  0,
  20,
  0,
  0,
  0,
  0,
  20,
  0,
  0,
  0,
  0,
  0,
  24,
  0,
  0,
  0,
  0,
  0,
  20,
  0,
  0,
  20,
  0,
  0,
  0,
  0,
  0,
  0,
  24,
  0,
  0,
  0,
  0,
  0,
  0,
  20
];
var RAYS = [
  17,
  0,
  0,
  0,
  0,
  0,
  0,
  16,
  0,
  0,
  0,
  0,
  0,
  0,
  15,
  0,
  0,
  17,
  0,
  0,
  0,
  0,
  0,
  16,
  0,
  0,
  0,
  0,
  0,
  15,
  0,
  0,
  0,
  0,
  17,
  0,
  0,
  0,
  0,
  16,
  0,
  0,
  0,
  0,
  15,
  0,
  0,
  0,
  0,
  0,
  0,
  17,
  0,
  0,
  0,
  16,
  0,
  0,
  0,
  15,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  17,
  0,
  0,
  16,
  0,
  0,
  15,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  17,
  0,
  16,
  0,
  15,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  17,
  16,
  15,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  0,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  -1,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  -15,
  -16,
  -17,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  -15,
  0,
  -16,
  0,
  -17,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  -15,
  0,
  0,
  -16,
  0,
  0,
  -17,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  -15,
  0,
  0,
  0,
  -16,
  0,
  0,
  0,
  -17,
  0,
  0,
  0,
  0,
  0,
  0,
  -15,
  0,
  0,
  0,
  0,
  -16,
  0,
  0,
  0,
  0,
  -17,
  0,
  0,
  0,
  0,
  -15,
  0,
  0,
  0,
  0,
  0,
  -16,
  0,
  0,
  0,
  0,
  0,
  -17,
  0,
  0,
  -15,
  0,
  0,
  0,
  0,
  0,
  0,
  -16,
  0,
  0,
  0,
  0,
  0,
  0,
  -17
];
var PIECE_MASKS = { p: 1, n: 2, b: 4, r: 8, q: 16, k: 32 };
var SYMBOLS = "pnbrqkPNBRQK";
var PROMOTIONS = [KNIGHT, BISHOP, ROOK, QUEEN];
var RANK_1 = 7;
var RANK_2 = 6;
var RANK_7 = 1;
var RANK_8 = 0;
var SIDES = {
  [KING]: BITS.KSIDE_CASTLE,
  [QUEEN]: BITS.QSIDE_CASTLE
};
var ROOKS = {
  w: [
    { square: Ox88.a1, flag: BITS.QSIDE_CASTLE },
    { square: Ox88.h1, flag: BITS.KSIDE_CASTLE }
  ],
  b: [
    { square: Ox88.a8, flag: BITS.QSIDE_CASTLE },
    { square: Ox88.h8, flag: BITS.KSIDE_CASTLE }
  ]
};
var SECOND_RANK = { b: RANK_7, w: RANK_2 };
var SAN_NULLMOVE = "--";
function rank(square) {
  return square >> 4;
}
function file(square) {
  return square & 15;
}
function isDigit(c) {
  return "0123456789".indexOf(c) !== -1;
}
function algebraic(square) {
  const f = file(square);
  const r = rank(square);
  return "abcdefgh".substring(f, f + 1) + "87654321".substring(r, r + 1);
}
function swapColor(color) {
  return color === WHITE ? BLACK : WHITE;
}
function validateFen(fen) {
  const tokens = fen.split(/\s+/);
  if (tokens.length !== 6) {
    return {
      ok: false,
      error: "Invalid FEN: must contain six space-delimited fields"
    };
  }
  const moveNumber = parseInt(tokens[5], 10);
  if (isNaN(moveNumber) || moveNumber <= 0) {
    return {
      ok: false,
      error: "Invalid FEN: move number must be a positive integer"
    };
  }
  const halfMoves = parseInt(tokens[4], 10);
  if (isNaN(halfMoves) || halfMoves < 0) {
    return {
      ok: false,
      error: "Invalid FEN: half move counter number must be a non-negative integer"
    };
  }
  if (!/^(-|[abcdefgh][36])$/.test(tokens[3])) {
    return { ok: false, error: "Invalid FEN: en-passant square is invalid" };
  }
  if (/[^kKqQ-]/.test(tokens[2])) {
    return { ok: false, error: "Invalid FEN: castling availability is invalid" };
  }
  if (!/^(w|b)$/.test(tokens[1])) {
    return { ok: false, error: "Invalid FEN: side-to-move is invalid" };
  }
  const rows = tokens[0].split("/");
  if (rows.length !== 8) {
    return {
      ok: false,
      error: "Invalid FEN: piece data does not contain 8 '/'-delimited rows"
    };
  }
  for (let i = 0; i < rows.length; i++) {
    let sumFields = 0;
    let previousWasNumber = false;
    for (let k = 0; k < rows[i].length; k++) {
      if (isDigit(rows[i][k])) {
        if (previousWasNumber) {
          return {
            ok: false,
            error: "Invalid FEN: piece data is invalid (consecutive number)"
          };
        }
        sumFields += parseInt(rows[i][k], 10);
        previousWasNumber = true;
      } else {
        if (!/^[prnbqkPRNBQK]$/.test(rows[i][k])) {
          return {
            ok: false,
            error: "Invalid FEN: piece data is invalid (invalid piece)"
          };
        }
        sumFields += 1;
        previousWasNumber = false;
      }
    }
    if (sumFields !== 8) {
      return {
        ok: false,
        error: "Invalid FEN: piece data is invalid (too many squares in rank)"
      };
    }
  }
  if (tokens[3][1] == "3" && tokens[1] == "w" || tokens[3][1] == "6" && tokens[1] == "b") {
    return { ok: false, error: "Invalid FEN: illegal en-passant square" };
  }
  const kings = [
    { color: "white", regex: /K/g },
    { color: "black", regex: /k/g }
  ];
  for (const { color, regex } of kings) {
    if (!regex.test(tokens[0])) {
      return { ok: false, error: `Invalid FEN: missing ${color} king` };
    }
    if ((tokens[0].match(regex) || []).length > 1) {
      return { ok: false, error: `Invalid FEN: too many ${color} kings` };
    }
  }
  if (Array.from(rows[0] + rows[7]).some((char) => char.toUpperCase() === "P")) {
    return {
      ok: false,
      error: "Invalid FEN: some pawns are on the edge rows"
    };
  }
  return { ok: true };
}
function getDisambiguator(move, moves) {
  const from = move.from;
  const to = move.to;
  const piece = move.piece;
  let ambiguities = 0;
  let sameRank = 0;
  let sameFile = 0;
  for (let i = 0, len = moves.length; i < len; i++) {
    const ambigFrom = moves[i].from;
    const ambigTo = moves[i].to;
    const ambigPiece = moves[i].piece;
    if (piece === ambigPiece && from !== ambigFrom && to === ambigTo) {
      ambiguities++;
      if (rank(from) === rank(ambigFrom)) {
        sameRank++;
      }
      if (file(from) === file(ambigFrom)) {
        sameFile++;
      }
    }
  }
  if (ambiguities > 0) {
    if (sameRank > 0 && sameFile > 0) {
      return algebraic(from);
    } else if (sameFile > 0) {
      return algebraic(from).charAt(1);
    } else {
      return algebraic(from).charAt(0);
    }
  }
  return "";
}
function addMove(moves, color, from, to, piece, captured = void 0, flags = BITS.NORMAL) {
  const r = rank(to);
  if (piece === PAWN && (r === RANK_1 || r === RANK_8)) {
    for (let i = 0; i < PROMOTIONS.length; i++) {
      const promotion = PROMOTIONS[i];
      moves.push({
        color,
        from,
        to,
        piece,
        captured,
        promotion,
        flags: flags | BITS.PROMOTION
      });
    }
  } else {
    moves.push({
      color,
      from,
      to,
      piece,
      captured,
      flags
    });
  }
}
function inferPieceType(san) {
  let pieceType = san.charAt(0);
  if (pieceType >= "a" && pieceType <= "h") {
    const matches = san.match(/[a-h]\d.*[a-h]\d/);
    if (matches) {
      return void 0;
    }
    return PAWN;
  }
  pieceType = pieceType.toLowerCase();
  if (pieceType === "o") {
    return KING;
  }
  return pieceType;
}
function strippedSan(move) {
  return move.replace(/=/, "").replace(/[+#]?[?!]*$/, "");
}
var Chess = class {
  _board = new Array(128);
  _turn = WHITE;
  _header = {};
  _kings = { w: EMPTY, b: EMPTY };
  _epSquare = -1;
  _halfMoves = 0;
  _moveNumber = 0;
  _history = [];
  _comments = {};
  _castling = { w: 0, b: 0 };
  _hash = 0n;
  // tracks number of times a position has been seen for repetition checking
  _positionCount = /* @__PURE__ */ new Map();
  constructor(fen = DEFAULT_POSITION, { skipValidation = false } = {}) {
    this.load(fen, { skipValidation });
  }
  clear({ preserveHeaders = false } = {}) {
    this._board = new Array(128);
    this._kings = { w: EMPTY, b: EMPTY };
    this._turn = WHITE;
    this._castling = { w: 0, b: 0 };
    this._epSquare = EMPTY;
    this._halfMoves = 0;
    this._moveNumber = 1;
    this._history = [];
    this._comments = {};
    this._header = preserveHeaders ? this._header : { ...HEADER_TEMPLATE };
    this._hash = this._computeHash();
    this._positionCount = /* @__PURE__ */ new Map();
    this._header["SetUp"] = null;
    this._header["FEN"] = null;
  }
  load(fen, { skipValidation = false, preserveHeaders = false } = {}) {
    let tokens = fen.split(/\s+/);
    if (tokens.length >= 2 && tokens.length < 6) {
      const adjustments = ["-", "-", "0", "1"];
      fen = tokens.concat(adjustments.slice(-(6 - tokens.length))).join(" ");
    }
    tokens = fen.split(/\s+/);
    if (!skipValidation) {
      const { ok, error } = validateFen(fen);
      if (!ok) {
        throw new Error(error);
      }
    }
    const position = tokens[0];
    let square = 0;
    this.clear({ preserveHeaders });
    for (let i = 0; i < position.length; i++) {
      const piece = position.charAt(i);
      if (piece === "/") {
        square += 8;
      } else if (isDigit(piece)) {
        square += parseInt(piece, 10);
      } else {
        const color = piece < "a" ? WHITE : BLACK;
        this._put({ type: piece.toLowerCase(), color }, algebraic(square));
        square++;
      }
    }
    this._turn = tokens[1];
    if (tokens[2].indexOf("K") > -1) {
      this._castling.w |= BITS.KSIDE_CASTLE;
    }
    if (tokens[2].indexOf("Q") > -1) {
      this._castling.w |= BITS.QSIDE_CASTLE;
    }
    if (tokens[2].indexOf("k") > -1) {
      this._castling.b |= BITS.KSIDE_CASTLE;
    }
    if (tokens[2].indexOf("q") > -1) {
      this._castling.b |= BITS.QSIDE_CASTLE;
    }
    this._epSquare = tokens[3] === "-" ? EMPTY : Ox88[tokens[3]];
    this._halfMoves = parseInt(tokens[4], 10);
    this._moveNumber = parseInt(tokens[5], 10);
    this._hash = this._computeHash();
    this._updateSetup(fen);
    this._incPositionCount();
  }
  fen({ forceEnpassantSquare = false } = {}) {
    let empty = 0;
    let fen = "";
    for (let i = Ox88.a8; i <= Ox88.h1; i++) {
      if (this._board[i]) {
        if (empty > 0) {
          fen += empty;
          empty = 0;
        }
        const { color, type: piece } = this._board[i];
        fen += color === WHITE ? piece.toUpperCase() : piece.toLowerCase();
      } else {
        empty++;
      }
      if (i + 1 & 136) {
        if (empty > 0) {
          fen += empty;
        }
        if (i !== Ox88.h1) {
          fen += "/";
        }
        empty = 0;
        i += 8;
      }
    }
    let castling = "";
    if (this._castling[WHITE] & BITS.KSIDE_CASTLE) {
      castling += "K";
    }
    if (this._castling[WHITE] & BITS.QSIDE_CASTLE) {
      castling += "Q";
    }
    if (this._castling[BLACK] & BITS.KSIDE_CASTLE) {
      castling += "k";
    }
    if (this._castling[BLACK] & BITS.QSIDE_CASTLE) {
      castling += "q";
    }
    castling = castling || "-";
    let epSquare = "-";
    if (this._epSquare !== EMPTY) {
      if (forceEnpassantSquare) {
        epSquare = algebraic(this._epSquare);
      } else {
        const bigPawnSquare = this._epSquare + (this._turn === WHITE ? 16 : -16);
        const squares = [bigPawnSquare + 1, bigPawnSquare - 1];
        for (const square of squares) {
          if (square & 136) {
            continue;
          }
          const color = this._turn;
          if (this._board[square]?.color === color && this._board[square]?.type === PAWN) {
            this._makeMove({
              color,
              from: square,
              to: this._epSquare,
              piece: PAWN,
              captured: PAWN,
              flags: BITS.EP_CAPTURE
            });
            const isLegal = !this._isKingAttacked(color);
            this._undoMove();
            if (isLegal) {
              epSquare = algebraic(this._epSquare);
              break;
            }
          }
        }
      }
    }
    return [
      fen,
      this._turn,
      castling,
      epSquare,
      this._halfMoves,
      this._moveNumber
    ].join(" ");
  }
  _pieceKey(i) {
    if (!this._board[i]) {
      return 0n;
    }
    const { color, type } = this._board[i];
    const colorIndex = {
      w: 0,
      b: 1
    }[color];
    const typeIndex = {
      p: 0,
      n: 1,
      b: 2,
      r: 3,
      q: 4,
      k: 5
    }[type];
    return PIECE_KEYS[colorIndex][typeIndex][i];
  }
  _epKey() {
    return this._epSquare === EMPTY ? 0n : EP_KEYS[this._epSquare & 7];
  }
  _castlingKey() {
    const index = this._castling.w >> 5 | this._castling.b >> 3;
    return CASTLING_KEYS[index];
  }
  _computeHash() {
    let hash = 0n;
    for (let i = Ox88.a8; i <= Ox88.h1; i++) {
      if (i & 136) {
        i += 7;
        continue;
      }
      if (this._board[i]) {
        hash ^= this._pieceKey(i);
      }
    }
    hash ^= this._epKey();
    hash ^= this._castlingKey();
    if (this._turn === "b") {
      hash ^= SIDE_KEY;
    }
    return hash;
  }
  /*
   * Called when the initial board setup is changed with put() or remove().
   * modifies the SetUp and FEN properties of the header object. If the FEN
   * is equal to the default position, the SetUp and FEN are deleted the setup
   * is only updated if history.length is zero, ie moves haven't been made.
   */
  _updateSetup(fen) {
    if (this._history.length > 0)
      return;
    if (fen !== DEFAULT_POSITION) {
      this._header["SetUp"] = "1";
      this._header["FEN"] = fen;
    } else {
      this._header["SetUp"] = null;
      this._header["FEN"] = null;
    }
  }
  reset() {
    this.load(DEFAULT_POSITION);
  }
  get(square) {
    return this._board[Ox88[square]];
  }
  findPiece(piece) {
    const squares = [];
    for (let i = Ox88.a8; i <= Ox88.h1; i++) {
      if (i & 136) {
        i += 7;
        continue;
      }
      if (!this._board[i] || this._board[i]?.color !== piece.color) {
        continue;
      }
      if (this._board[i].color === piece.color && this._board[i].type === piece.type) {
        squares.push(algebraic(i));
      }
    }
    return squares;
  }
  put({ type, color }, square) {
    if (this._put({ type, color }, square)) {
      this._updateCastlingRights();
      this._updateEnPassantSquare();
      this._updateSetup(this.fen());
      return true;
    }
    return false;
  }
  _set(sq, piece) {
    this._hash ^= this._pieceKey(sq);
    this._board[sq] = piece;
    this._hash ^= this._pieceKey(sq);
  }
  _put({ type, color }, square) {
    if (SYMBOLS.indexOf(type.toLowerCase()) === -1) {
      return false;
    }
    if (!(square in Ox88)) {
      return false;
    }
    const sq = Ox88[square];
    if (type == KING && !(this._kings[color] == EMPTY || this._kings[color] == sq)) {
      return false;
    }
    const currentPieceOnSquare = this._board[sq];
    if (currentPieceOnSquare && currentPieceOnSquare.type === KING) {
      this._kings[currentPieceOnSquare.color] = EMPTY;
    }
    this._set(sq, { type, color });
    if (type === KING) {
      this._kings[color] = sq;
    }
    return true;
  }
  _clear(sq) {
    this._hash ^= this._pieceKey(sq);
    delete this._board[sq];
  }
  remove(square) {
    const piece = this.get(square);
    this._clear(Ox88[square]);
    if (piece && piece.type === KING) {
      this._kings[piece.color] = EMPTY;
    }
    this._updateCastlingRights();
    this._updateEnPassantSquare();
    this._updateSetup(this.fen());
    return piece;
  }
  _updateCastlingRights() {
    this._hash ^= this._castlingKey();
    const whiteKingInPlace = this._board[Ox88.e1]?.type === KING && this._board[Ox88.e1]?.color === WHITE;
    const blackKingInPlace = this._board[Ox88.e8]?.type === KING && this._board[Ox88.e8]?.color === BLACK;
    if (!whiteKingInPlace || this._board[Ox88.a1]?.type !== ROOK || this._board[Ox88.a1]?.color !== WHITE) {
      this._castling.w &= -65;
    }
    if (!whiteKingInPlace || this._board[Ox88.h1]?.type !== ROOK || this._board[Ox88.h1]?.color !== WHITE) {
      this._castling.w &= -33;
    }
    if (!blackKingInPlace || this._board[Ox88.a8]?.type !== ROOK || this._board[Ox88.a8]?.color !== BLACK) {
      this._castling.b &= -65;
    }
    if (!blackKingInPlace || this._board[Ox88.h8]?.type !== ROOK || this._board[Ox88.h8]?.color !== BLACK) {
      this._castling.b &= -33;
    }
    this._hash ^= this._castlingKey();
  }
  _updateEnPassantSquare() {
    if (this._epSquare === EMPTY) {
      return;
    }
    const startSquare = this._epSquare + (this._turn === WHITE ? -16 : 16);
    const currentSquare = this._epSquare + (this._turn === WHITE ? 16 : -16);
    const attackers = [currentSquare + 1, currentSquare - 1];
    if (this._board[startSquare] !== null || this._board[this._epSquare] !== null || this._board[currentSquare]?.color !== swapColor(this._turn) || this._board[currentSquare]?.type !== PAWN) {
      this._hash ^= this._epKey();
      this._epSquare = EMPTY;
      return;
    }
    const canCapture = (square) => !(square & 136) && this._board[square]?.color === this._turn && this._board[square]?.type === PAWN;
    if (!attackers.some(canCapture)) {
      this._hash ^= this._epKey();
      this._epSquare = EMPTY;
    }
  }
  _attacked(color, square, verbose) {
    const attackers = [];
    for (let i = Ox88.a8; i <= Ox88.h1; i++) {
      if (i & 136) {
        i += 7;
        continue;
      }
      if (this._board[i] === void 0 || this._board[i].color !== color) {
        continue;
      }
      const piece = this._board[i];
      const difference = i - square;
      if (difference === 0) {
        continue;
      }
      const index = difference + 119;
      if (ATTACKS[index] & PIECE_MASKS[piece.type]) {
        if (piece.type === PAWN) {
          if (difference > 0 && piece.color === WHITE || difference <= 0 && piece.color === BLACK) {
            if (!verbose) {
              return true;
            } else {
              attackers.push(algebraic(i));
            }
          }
          continue;
        }
        if (piece.type === "n" || piece.type === "k") {
          if (!verbose) {
            return true;
          } else {
            attackers.push(algebraic(i));
            continue;
          }
        }
        const offset = RAYS[index];
        let j = i + offset;
        let blocked = false;
        while (j !== square) {
          if (this._board[j] != null) {
            blocked = true;
            break;
          }
          j += offset;
        }
        if (!blocked) {
          if (!verbose) {
            return true;
          } else {
            attackers.push(algebraic(i));
            continue;
          }
        }
      }
    }
    if (verbose) {
      return attackers;
    } else {
      return false;
    }
  }
  attackers(square, attackedBy) {
    if (!attackedBy) {
      return this._attacked(this._turn, Ox88[square], true);
    } else {
      return this._attacked(attackedBy, Ox88[square], true);
    }
  }
  _isKingAttacked(color) {
    const square = this._kings[color];
    return square === -1 ? false : this._attacked(swapColor(color), square);
  }
  hash() {
    return this._hash.toString(16);
  }
  isAttacked(square, attackedBy) {
    return this._attacked(attackedBy, Ox88[square]);
  }
  isCheck() {
    return this._isKingAttacked(this._turn);
  }
  inCheck() {
    return this.isCheck();
  }
  isCheckmate() {
    return this.isCheck() && this._moves().length === 0;
  }
  isStalemate() {
    return !this.isCheck() && this._moves().length === 0;
  }
  isInsufficientMaterial() {
    const pieces = {
      b: 0,
      n: 0,
      r: 0,
      q: 0,
      k: 0,
      p: 0
    };
    const bishops = [];
    let numPieces = 0;
    let squareColor = 0;
    for (let i = Ox88.a8; i <= Ox88.h1; i++) {
      squareColor = (squareColor + 1) % 2;
      if (i & 136) {
        i += 7;
        continue;
      }
      const piece = this._board[i];
      if (piece) {
        pieces[piece.type] = piece.type in pieces ? pieces[piece.type] + 1 : 1;
        if (piece.type === BISHOP) {
          bishops.push(squareColor);
        }
        numPieces++;
      }
    }
    if (numPieces === 2) {
      return true;
    } else if (
      // k vs. kn .... or .... k vs. kb
      numPieces === 3 && (pieces[BISHOP] === 1 || pieces[KNIGHT] === 1)
    ) {
      return true;
    } else if (numPieces === pieces[BISHOP] + 2) {
      let sum = 0;
      const len = bishops.length;
      for (let i = 0; i < len; i++) {
        sum += bishops[i];
      }
      if (sum === 0 || sum === len) {
        return true;
      }
    }
    return false;
  }
  isThreefoldRepetition() {
    return this._getPositionCount(this._hash) >= 3;
  }
  isDrawByFiftyMoves() {
    return this._halfMoves >= 100;
  }
  isDraw() {
    return this.isDrawByFiftyMoves() || this.isStalemate() || this.isInsufficientMaterial() || this.isThreefoldRepetition();
  }
  isGameOver() {
    return this.isCheckmate() || this.isDraw();
  }
  moves({ verbose = false, square = void 0, piece = void 0 } = {}) {
    const moves = this._moves({ square, piece });
    if (verbose) {
      return moves.map((move) => new Move(this, move));
    } else {
      return moves.map((move) => this._moveToSan(move, moves));
    }
  }
  _moves({ legal = true, piece = void 0, square = void 0 } = {}) {
    const forSquare = square ? square.toLowerCase() : void 0;
    const forPiece = piece?.toLowerCase();
    const moves = [];
    const us = this._turn;
    const them = swapColor(us);
    let firstSquare = Ox88.a8;
    let lastSquare = Ox88.h1;
    let singleSquare = false;
    if (forSquare) {
      if (!(forSquare in Ox88)) {
        return [];
      } else {
        firstSquare = lastSquare = Ox88[forSquare];
        singleSquare = true;
      }
    }
    for (let from = firstSquare; from <= lastSquare; from++) {
      if (from & 136) {
        from += 7;
        continue;
      }
      if (!this._board[from] || this._board[from].color === them) {
        continue;
      }
      const { type } = this._board[from];
      let to;
      if (type === PAWN) {
        if (forPiece && forPiece !== type)
          continue;
        to = from + PAWN_OFFSETS[us][0];
        if (!this._board[to]) {
          addMove(moves, us, from, to, PAWN);
          to = from + PAWN_OFFSETS[us][1];
          if (SECOND_RANK[us] === rank(from) && !this._board[to]) {
            addMove(moves, us, from, to, PAWN, void 0, BITS.BIG_PAWN);
          }
        }
        for (let j = 2; j < 4; j++) {
          to = from + PAWN_OFFSETS[us][j];
          if (to & 136)
            continue;
          if (this._board[to]?.color === them) {
            addMove(moves, us, from, to, PAWN, this._board[to].type, BITS.CAPTURE);
          } else if (to === this._epSquare) {
            addMove(moves, us, from, to, PAWN, PAWN, BITS.EP_CAPTURE);
          }
        }
      } else {
        if (forPiece && forPiece !== type)
          continue;
        for (let j = 0, len = PIECE_OFFSETS[type].length; j < len; j++) {
          const offset = PIECE_OFFSETS[type][j];
          to = from;
          while (true) {
            to += offset;
            if (to & 136)
              break;
            if (!this._board[to]) {
              addMove(moves, us, from, to, type);
            } else {
              if (this._board[to].color === us)
                break;
              addMove(moves, us, from, to, type, this._board[to].type, BITS.CAPTURE);
              break;
            }
            if (type === KNIGHT || type === KING)
              break;
          }
        }
      }
    }
    if (forPiece === void 0 || forPiece === KING) {
      if (!singleSquare || lastSquare === this._kings[us]) {
        if (this._castling[us] & BITS.KSIDE_CASTLE) {
          const castlingFrom = this._kings[us];
          const castlingTo = castlingFrom + 2;
          if (!this._board[castlingFrom + 1] && !this._board[castlingTo] && !this._attacked(them, this._kings[us]) && !this._attacked(them, castlingFrom + 1) && !this._attacked(them, castlingTo)) {
            addMove(moves, us, this._kings[us], castlingTo, KING, void 0, BITS.KSIDE_CASTLE);
          }
        }
        if (this._castling[us] & BITS.QSIDE_CASTLE) {
          const castlingFrom = this._kings[us];
          const castlingTo = castlingFrom - 2;
          if (!this._board[castlingFrom - 1] && !this._board[castlingFrom - 2] && !this._board[castlingFrom - 3] && !this._attacked(them, this._kings[us]) && !this._attacked(them, castlingFrom - 1) && !this._attacked(them, castlingTo)) {
            addMove(moves, us, this._kings[us], castlingTo, KING, void 0, BITS.QSIDE_CASTLE);
          }
        }
      }
    }
    if (!legal || this._kings[us] === -1) {
      return moves;
    }
    const legalMoves = [];
    for (let i = 0, len = moves.length; i < len; i++) {
      this._makeMove(moves[i]);
      if (!this._isKingAttacked(us)) {
        legalMoves.push(moves[i]);
      }
      this._undoMove();
    }
    return legalMoves;
  }
  move(move, { strict = false } = {}) {
    let moveObj = null;
    if (typeof move === "string") {
      moveObj = this._moveFromSan(move, strict);
    } else if (move === null) {
      moveObj = this._moveFromSan(SAN_NULLMOVE, strict);
    } else if (typeof move === "object") {
      const moves = this._moves();
      for (let i = 0, len = moves.length; i < len; i++) {
        if (move.from === algebraic(moves[i].from) && move.to === algebraic(moves[i].to) && (!("promotion" in moves[i]) || move.promotion === moves[i].promotion)) {
          moveObj = moves[i];
          break;
        }
      }
    }
    if (!moveObj) {
      if (typeof move === "string") {
        throw new Error(`Invalid move: ${move}`);
      } else {
        throw new Error(`Invalid move: ${JSON.stringify(move)}`);
      }
    }
    if (this.isCheck() && moveObj.flags & BITS.NULL_MOVE) {
      throw new Error("Null move not allowed when in check");
    }
    const prettyMove = new Move(this, moveObj);
    this._makeMove(moveObj);
    this._incPositionCount();
    return prettyMove;
  }
  _push(move) {
    this._history.push({
      move,
      kings: { b: this._kings.b, w: this._kings.w },
      turn: this._turn,
      castling: { b: this._castling.b, w: this._castling.w },
      epSquare: this._epSquare,
      halfMoves: this._halfMoves,
      moveNumber: this._moveNumber
    });
  }
  _movePiece(from, to) {
    this._hash ^= this._pieceKey(from);
    this._board[to] = this._board[from];
    delete this._board[from];
    this._hash ^= this._pieceKey(to);
  }
  _makeMove(move) {
    const us = this._turn;
    const them = swapColor(us);
    this._push(move);
    if (move.flags & BITS.NULL_MOVE) {
      if (us === BLACK) {
        this._moveNumber++;
      }
      this._halfMoves++;
      this._turn = them;
      this._epSquare = EMPTY;
      return;
    }
    this._hash ^= this._epKey();
    this._hash ^= this._castlingKey();
    if (move.captured) {
      this._hash ^= this._pieceKey(move.to);
    }
    this._movePiece(move.from, move.to);
    if (move.flags & BITS.EP_CAPTURE) {
      if (this._turn === BLACK) {
        this._clear(move.to - 16);
      } else {
        this._clear(move.to + 16);
      }
    }
    if (move.promotion) {
      this._clear(move.to);
      this._set(move.to, { type: move.promotion, color: us });
    }
    if (this._board[move.to].type === KING) {
      this._kings[us] = move.to;
      if (move.flags & BITS.KSIDE_CASTLE) {
        const castlingTo = move.to - 1;
        const castlingFrom = move.to + 1;
        this._movePiece(castlingFrom, castlingTo);
      } else if (move.flags & BITS.QSIDE_CASTLE) {
        const castlingTo = move.to + 1;
        const castlingFrom = move.to - 2;
        this._movePiece(castlingFrom, castlingTo);
      }
      this._castling[us] = 0;
    }
    if (this._castling[us]) {
      for (let i = 0, len = ROOKS[us].length; i < len; i++) {
        if (move.from === ROOKS[us][i].square && this._castling[us] & ROOKS[us][i].flag) {
          this._castling[us] ^= ROOKS[us][i].flag;
          break;
        }
      }
    }
    if (this._castling[them]) {
      for (let i = 0, len = ROOKS[them].length; i < len; i++) {
        if (move.to === ROOKS[them][i].square && this._castling[them] & ROOKS[them][i].flag) {
          this._castling[them] ^= ROOKS[them][i].flag;
          break;
        }
      }
    }
    this._hash ^= this._castlingKey();
    if (move.flags & BITS.BIG_PAWN) {
      let epSquare;
      if (us === BLACK) {
        epSquare = move.to - 16;
      } else {
        epSquare = move.to + 16;
      }
      if (!(move.to - 1 & 136) && this._board[move.to - 1]?.type === PAWN && this._board[move.to - 1]?.color === them || !(move.to + 1 & 136) && this._board[move.to + 1]?.type === PAWN && this._board[move.to + 1]?.color === them) {
        this._epSquare = epSquare;
        this._hash ^= this._epKey();
      } else {
        this._epSquare = EMPTY;
      }
    } else {
      this._epSquare = EMPTY;
    }
    if (move.piece === PAWN) {
      this._halfMoves = 0;
    } else if (move.flags & (BITS.CAPTURE | BITS.EP_CAPTURE)) {
      this._halfMoves = 0;
    } else {
      this._halfMoves++;
    }
    if (us === BLACK) {
      this._moveNumber++;
    }
    this._turn = them;
    this._hash ^= SIDE_KEY;
  }
  undo() {
    const hash = this._hash;
    const move = this._undoMove();
    if (move) {
      const prettyMove = new Move(this, move);
      this._decPositionCount(hash);
      return prettyMove;
    }
    return null;
  }
  _undoMove() {
    const old = this._history.pop();
    if (old === void 0) {
      return null;
    }
    this._hash ^= this._epKey();
    this._hash ^= this._castlingKey();
    const move = old.move;
    this._kings = old.kings;
    this._turn = old.turn;
    this._castling = old.castling;
    this._epSquare = old.epSquare;
    this._halfMoves = old.halfMoves;
    this._moveNumber = old.moveNumber;
    this._hash ^= this._epKey();
    this._hash ^= this._castlingKey();
    this._hash ^= SIDE_KEY;
    const us = this._turn;
    const them = swapColor(us);
    if (move.flags & BITS.NULL_MOVE) {
      return move;
    }
    this._movePiece(move.to, move.from);
    if (move.piece) {
      this._clear(move.from);
      this._set(move.from, { type: move.piece, color: us });
    }
    if (move.captured) {
      if (move.flags & BITS.EP_CAPTURE) {
        let index;
        if (us === BLACK) {
          index = move.to - 16;
        } else {
          index = move.to + 16;
        }
        this._set(index, { type: PAWN, color: them });
      } else {
        this._set(move.to, { type: move.captured, color: them });
      }
    }
    if (move.flags & (BITS.KSIDE_CASTLE | BITS.QSIDE_CASTLE)) {
      let castlingTo, castlingFrom;
      if (move.flags & BITS.KSIDE_CASTLE) {
        castlingTo = move.to + 1;
        castlingFrom = move.to - 1;
      } else {
        castlingTo = move.to - 2;
        castlingFrom = move.to + 1;
      }
      this._movePiece(castlingFrom, castlingTo);
    }
    return move;
  }
  pgn({ newline = "\n", maxWidth = 0 } = {}) {
    const result = [];
    let headerExists = false;
    for (const i in this._header) {
      const headerTag = this._header[i];
      if (headerTag)
        result.push(`[${i} "${this._header[i]}"]` + newline);
      headerExists = true;
    }
    if (headerExists && this._history.length) {
      result.push(newline);
    }
    const appendComment = (moveString2) => {
      const comment = this._comments[this.fen()];
      if (typeof comment !== "undefined") {
        const delimiter = moveString2.length > 0 ? " " : "";
        moveString2 = `${moveString2}${delimiter}{${comment}}`;
      }
      return moveString2;
    };
    const reversedHistory = [];
    while (this._history.length > 0) {
      reversedHistory.push(this._undoMove());
    }
    const moves = [];
    let moveString = "";
    if (reversedHistory.length === 0) {
      moves.push(appendComment(""));
    }
    while (reversedHistory.length > 0) {
      moveString = appendComment(moveString);
      const move = reversedHistory.pop();
      if (!move) {
        break;
      }
      if (!this._history.length && move.color === "b") {
        const prefix = `${this._moveNumber}. ...`;
        moveString = moveString ? `${moveString} ${prefix}` : prefix;
      } else if (move.color === "w") {
        if (moveString.length) {
          moves.push(moveString);
        }
        moveString = this._moveNumber + ".";
      }
      moveString = moveString + " " + this._moveToSan(move, this._moves({ legal: true }));
      this._makeMove(move);
    }
    if (moveString.length) {
      moves.push(appendComment(moveString));
    }
    moves.push(this._header.Result || "*");
    if (maxWidth === 0) {
      return result.join("") + moves.join(" ");
    }
    const strip = function() {
      if (result.length > 0 && result[result.length - 1] === " ") {
        result.pop();
        return true;
      }
      return false;
    };
    const wrapComment = function(width, move) {
      for (const token of move.split(" ")) {
        if (!token) {
          continue;
        }
        if (width + token.length > maxWidth) {
          while (strip()) {
            width--;
          }
          result.push(newline);
          width = 0;
        }
        result.push(token);
        width += token.length;
        result.push(" ");
        width++;
      }
      if (strip()) {
        width--;
      }
      return width;
    };
    let currentWidth = 0;
    for (let i = 0; i < moves.length; i++) {
      if (currentWidth + moves[i].length > maxWidth) {
        if (moves[i].includes("{")) {
          currentWidth = wrapComment(currentWidth, moves[i]);
          continue;
        }
      }
      if (currentWidth + moves[i].length > maxWidth && i !== 0) {
        if (result[result.length - 1] === " ") {
          result.pop();
        }
        result.push(newline);
        currentWidth = 0;
      } else if (i !== 0) {
        result.push(" ");
        currentWidth++;
      }
      result.push(moves[i]);
      currentWidth += moves[i].length;
    }
    return result.join("");
  }
  /**
   * @deprecated Use `setHeader` and `getHeaders` instead. This method will return null header tags (which is not what you want)
   */
  header(...args) {
    for (let i = 0; i < args.length; i += 2) {
      if (typeof args[i] === "string" && typeof args[i + 1] === "string") {
        this._header[args[i]] = args[i + 1];
      }
    }
    return this._header;
  }
  // TODO: value validation per spec
  setHeader(key, value) {
    this._header[key] = value ?? SEVEN_TAG_ROSTER[key] ?? null;
    return this.getHeaders();
  }
  removeHeader(key) {
    if (key in this._header) {
      this._header[key] = SEVEN_TAG_ROSTER[key] || null;
      return true;
    }
    return false;
  }
  // return only non-null headers (omit placemarker nulls)
  getHeaders() {
    const nonNullHeaders = {};
    for (const [key, value] of Object.entries(this._header)) {
      if (value !== null) {
        nonNullHeaders[key] = value;
      }
    }
    return nonNullHeaders;
  }
  loadPgn(pgn2, { strict = false, newlineChar = "\r?\n" } = {}) {
    if (newlineChar !== "\r?\n") {
      pgn2 = pgn2.replace(new RegExp(newlineChar, "g"), "\n");
    }
    const parsedPgn = peg$parse(pgn2);
    this.reset();
    const headers = parsedPgn.headers;
    let fen = "";
    for (const key in headers) {
      if (key.toLowerCase() === "fen") {
        fen = headers[key];
      }
      this.header(key, headers[key]);
    }
    if (!strict) {
      if (fen) {
        this.load(fen, { preserveHeaders: true });
      }
    } else {
      if (headers["SetUp"] === "1") {
        if (!("FEN" in headers)) {
          throw new Error("Invalid PGN: FEN tag must be supplied with SetUp tag");
        }
        this.load(headers["FEN"], { preserveHeaders: true });
      }
    }
    let node2 = parsedPgn.root;
    while (node2) {
      if (node2.move) {
        const move = this._moveFromSan(node2.move, strict);
        if (move == null) {
          throw new Error(`Invalid move in PGN: ${node2.move}`);
        } else {
          this._makeMove(move);
          this._incPositionCount();
        }
      }
      if (node2.comment !== void 0) {
        this._comments[this.fen()] = node2.comment;
      }
      node2 = node2.variations[0];
    }
    const result = parsedPgn.result;
    if (result && Object.keys(this._header).length && this._header["Result"] !== result) {
      this.setHeader("Result", result);
    }
  }
  /*
   * Convert a move from 0x88 coordinates to Standard Algebraic Notation
   * (SAN)
   *
   * @param {boolean} strict Use the strict SAN parser. It will throw errors
   * on overly disambiguated moves (see below):
   *
   * r1bqkbnr/ppp2ppp/2n5/1B1pP3/4P3/8/PPPP2PP/RNBQK1NR b KQkq - 2 4
   * 4. ... Nge7 is overly disambiguated because the knight on c6 is pinned
   * 4. ... Ne7 is technically the valid SAN
   */
  _moveToSan(move, moves) {
    let output = "";
    if (move.flags & BITS.KSIDE_CASTLE) {
      output = "O-O";
    } else if (move.flags & BITS.QSIDE_CASTLE) {
      output = "O-O-O";
    } else if (move.flags & BITS.NULL_MOVE) {
      return SAN_NULLMOVE;
    } else {
      if (move.piece !== PAWN) {
        const disambiguator = getDisambiguator(move, moves);
        output += move.piece.toUpperCase() + disambiguator;
      }
      if (move.flags & (BITS.CAPTURE | BITS.EP_CAPTURE)) {
        if (move.piece === PAWN) {
          output += algebraic(move.from)[0];
        }
        output += "x";
      }
      output += algebraic(move.to);
      if (move.promotion) {
        output += "=" + move.promotion.toUpperCase();
      }
    }
    this._makeMove(move);
    if (this.isCheck()) {
      if (this.isCheckmate()) {
        output += "#";
      } else {
        output += "+";
      }
    }
    this._undoMove();
    return output;
  }
  // convert a move from Standard Algebraic Notation (SAN) to 0x88 coordinates
  _moveFromSan(move, strict = false) {
    let cleanMove = strippedSan(move);
    if (!strict) {
      if (cleanMove === "0-0") {
        cleanMove = "O-O";
      } else if (cleanMove === "0-0-0") {
        cleanMove = "O-O-O";
      }
    }
    if (cleanMove == SAN_NULLMOVE) {
      const res = {
        color: this._turn,
        from: 0,
        to: 0,
        piece: "k",
        flags: BITS.NULL_MOVE
      };
      return res;
    }
    let pieceType = inferPieceType(cleanMove);
    let moves = this._moves({ legal: true, piece: pieceType });
    for (let i = 0, len = moves.length; i < len; i++) {
      if (cleanMove === strippedSan(this._moveToSan(moves[i], moves))) {
        return moves[i];
      }
    }
    if (strict) {
      return null;
    }
    let piece = void 0;
    let matches = void 0;
    let from = void 0;
    let to = void 0;
    let promotion = void 0;
    let overlyDisambiguated = false;
    matches = cleanMove.match(/([pnbrqkPNBRQK])?([a-h][1-8])x?-?([a-h][1-8])([qrbnQRBN])?/);
    if (matches) {
      piece = matches[1];
      from = matches[2];
      to = matches[3];
      promotion = matches[4];
      if (from.length == 1) {
        overlyDisambiguated = true;
      }
    } else {
      matches = cleanMove.match(/([pnbrqkPNBRQK])?([a-h]?[1-8]?)x?-?([a-h][1-8])([qrbnQRBN])?/);
      if (matches) {
        piece = matches[1];
        from = matches[2];
        to = matches[3];
        promotion = matches[4];
        if (from.length == 1) {
          overlyDisambiguated = true;
        }
      }
    }
    pieceType = inferPieceType(cleanMove);
    moves = this._moves({
      legal: true,
      piece: piece ? piece : pieceType
    });
    if (!to) {
      return null;
    }
    for (let i = 0, len = moves.length; i < len; i++) {
      if (!from) {
        if (cleanMove === strippedSan(this._moveToSan(moves[i], moves)).replace("x", "")) {
          return moves[i];
        }
      } else if ((!piece || piece.toLowerCase() == moves[i].piece) && Ox88[from] == moves[i].from && Ox88[to] == moves[i].to && (!promotion || promotion.toLowerCase() == moves[i].promotion)) {
        return moves[i];
      } else if (overlyDisambiguated) {
        const square = algebraic(moves[i].from);
        if ((!piece || piece.toLowerCase() == moves[i].piece) && Ox88[to] == moves[i].to && (from == square[0] || from == square[1]) && (!promotion || promotion.toLowerCase() == moves[i].promotion)) {
          return moves[i];
        }
      }
    }
    return null;
  }
  ascii() {
    let s = "   +------------------------+\n";
    for (let i = Ox88.a8; i <= Ox88.h1; i++) {
      if (file(i) === 0) {
        s += " " + "87654321"[rank(i)] + " |";
      }
      if (this._board[i]) {
        const piece = this._board[i].type;
        const color = this._board[i].color;
        const symbol = color === WHITE ? piece.toUpperCase() : piece.toLowerCase();
        s += " " + symbol + " ";
      } else {
        s += " . ";
      }
      if (i + 1 & 136) {
        s += "|\n";
        i += 8;
      }
    }
    s += "   +------------------------+\n";
    s += "     a  b  c  d  e  f  g  h";
    return s;
  }
  perft(depth) {
    const moves = this._moves({ legal: false });
    let nodes = 0;
    const color = this._turn;
    for (let i = 0, len = moves.length; i < len; i++) {
      this._makeMove(moves[i]);
      if (!this._isKingAttacked(color)) {
        if (depth - 1 > 0) {
          nodes += this.perft(depth - 1);
        } else {
          nodes++;
        }
      }
      this._undoMove();
    }
    return nodes;
  }
  setTurn(color) {
    if (this._turn == color) {
      return false;
    }
    this.move("--");
    return true;
  }
  turn() {
    return this._turn;
  }
  board() {
    const output = [];
    let row = [];
    for (let i = Ox88.a8; i <= Ox88.h1; i++) {
      if (this._board[i] == null) {
        row.push(null);
      } else {
        row.push({
          square: algebraic(i),
          type: this._board[i].type,
          color: this._board[i].color
        });
      }
      if (i + 1 & 136) {
        output.push(row);
        row = [];
        i += 8;
      }
    }
    return output;
  }
  squareColor(square) {
    if (square in Ox88) {
      const sq = Ox88[square];
      return (rank(sq) + file(sq)) % 2 === 0 ? "light" : "dark";
    }
    return null;
  }
  history({ verbose = false } = {}) {
    const reversedHistory = [];
    const moveHistory = [];
    while (this._history.length > 0) {
      reversedHistory.push(this._undoMove());
    }
    while (true) {
      const move = reversedHistory.pop();
      if (!move) {
        break;
      }
      if (verbose) {
        moveHistory.push(new Move(this, move));
      } else {
        moveHistory.push(this._moveToSan(move, this._moves()));
      }
      this._makeMove(move);
    }
    return moveHistory;
  }
  /*
   * Keeps track of position occurrence counts for the purpose of repetition
   * checking. Old positions are removed from the map if their counts are reduced to 0.
   */
  _getPositionCount(hash) {
    return this._positionCount.get(hash) ?? 0;
  }
  _incPositionCount() {
    this._positionCount.set(this._hash, (this._positionCount.get(this._hash) ?? 0) + 1);
  }
  _decPositionCount(hash) {
    const currentCount = this._positionCount.get(hash) ?? 0;
    if (currentCount === 1) {
      this._positionCount.delete(hash);
    } else {
      this._positionCount.set(hash, currentCount - 1);
    }
  }
  _pruneComments() {
    const reversedHistory = [];
    const currentComments = {};
    const copyComment = (fen) => {
      if (fen in this._comments) {
        currentComments[fen] = this._comments[fen];
      }
    };
    while (this._history.length > 0) {
      reversedHistory.push(this._undoMove());
    }
    copyComment(this.fen());
    while (true) {
      const move = reversedHistory.pop();
      if (!move) {
        break;
      }
      this._makeMove(move);
      copyComment(this.fen());
    }
    this._comments = currentComments;
  }
  getComment() {
    return this._comments[this.fen()];
  }
  setComment(comment) {
    this._comments[this.fen()] = comment.replace("{", "[").replace("}", "]");
  }
  /**
   * @deprecated Renamed to `removeComment` for consistency
   */
  deleteComment() {
    return this.removeComment();
  }
  removeComment() {
    const comment = this._comments[this.fen()];
    delete this._comments[this.fen()];
    return comment;
  }
  getComments() {
    this._pruneComments();
    return Object.keys(this._comments).map((fen) => {
      return { fen, comment: this._comments[fen] };
    });
  }
  /**
   * @deprecated Renamed to `removeComments` for consistency
   */
  deleteComments() {
    return this.removeComments();
  }
  removeComments() {
    this._pruneComments();
    return Object.keys(this._comments).map((fen) => {
      const comment = this._comments[fen];
      delete this._comments[fen];
      return { fen, comment };
    });
  }
  setCastlingRights(color, rights) {
    for (const side of [KING, QUEEN]) {
      if (rights[side] !== void 0) {
        if (rights[side]) {
          this._castling[color] |= SIDES[side];
        } else {
          this._castling[color] &= ~SIDES[side];
        }
      }
    }
    this._updateCastlingRights();
    const result = this.getCastlingRights(color);
    return (rights[KING] === void 0 || rights[KING] === result[KING]) && (rights[QUEEN] === void 0 || rights[QUEEN] === result[QUEEN]);
  }
  getCastlingRights(color) {
    return {
      [KING]: (this._castling[color] & SIDES[KING]) !== 0,
      [QUEEN]: (this._castling[color] & SIDES[QUEEN]) !== 0
    };
  }
  moveNumber() {
    return this._moveNumber;
  }
};

// ../native/commentary.mjs
var VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
var NAME = { p: "pion", n: "cavalier", b: "fou", r: "tour", q: "dame", k: "roi" };
var ART = { p: "le pion", n: "le cavalier", b: "le fou", r: "la tour", q: "la dame", k: "le roi" };
var FR = { K: "R", Q: "D", R: "T", B: "F", N: "C" };
var sanFr = (san) => san.replace(/[KQRBN]/g, (c) => FR[c]);
var uciMove = (uci) => ({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || void 0 });
var other = (c) => c === "w" ? "b" : "w";
var piecePhrase = (type, sq) => `${ART[type]} en ${sq}`;
function piecesOf(g, color) {
  const out = [];
  for (const row of g.board()) for (const p of row) if (p && p.color === color) out.push(p);
  return out;
}
function hanging(g, color) {
  const res = [];
  for (const p of piecesOf(g, color)) {
    if (p.type === "k" || p.type === "p") continue;
    const att = g.attackers(p.square, other(color));
    if (!att.length) continue;
    const def = g.attackers(p.square, color);
    const cheapest = Math.min(...att.map((s) => VALUE[g.get(s).type]));
    if (!def.length || cheapest < VALUE[p.type]) res.push(p);
  }
  return res;
}
function describe(fen, uci, { forPlayedMove = false, prevTo = null } = {}) {
  const before = new Chess(fen);
  let mv;
  try {
    mv = before.move(uciMove(uci));
  } catch {
    return { san: uci, fr: uci, notes: [], mate: false };
  }
  const g = new Chess(mv.after || before.fen());
  const me2 = mv.color, opp = other(me2);
  const notes = [];
  const mate = g.isCheckmate();
  if (mate) notes.push("\xE9chec et mat");
  if (mv.san.startsWith("O-O")) notes.push(mv.san.startsWith("O-O-O") ? "grand roque" : "petit roque");
  if (mv.captured) {
    const sqCapt = mv.isEnPassant?.() || mv.flags.includes("e") ? mv.to[0] + mv.from[1] : mv.to;
    const b0 = new Chess(fen);
    const defended = b0.attackers(sqCapt, opp).length > 0;
    const recapture = prevTo === mv.to;
    let s = `${recapture ? "reprend" : "prend"} ${piecePhrase(mv.captured, sqCapt)}`;
    if (recapture) {
    } else if (!defended) s += " gratuitement";
    else if (VALUE[mv.captured] > VALUE[mv.piece]) s += " (gain de mat\xE9riel)";
    notes.push(s);
  }
  if (mv.promotion) notes.push(`promotion en ${NAME[mv.promotion]}`);
  if (!mate && g.inCheck()) notes.push("\xE9chec");
  if (!mate) {
    const targets = [];
    for (const p of piecesOf(g, opp)) {
      if (!g.attackers(p.square, me2).includes(mv.to)) continue;
      const undefended = g.attackers(p.square, opp).length === 0;
      if (p.type === "k" || VALUE[p.type] > VALUE[mv.piece] || undefended && p.type !== "p") targets.push(p);
    }
    const stillAttackable = g.attackers(mv.to, opp).length === 0 || g.attackers(mv.to, me2).length > 0;
    if (targets.length >= 2 && stillAttackable) {
      targets.sort((a, b) => VALUE[b.type] - VALUE[a.type]);
      notes.push(`fourchette sur ${targets.map((p) => ART[p.type] + (p.type === "k" ? "" : " en " + p.square)).join(" et ")}`);
    } else if (targets.length === 1 && targets[0].type !== "k" && stillAttackable) {
      notes.push(`attaque ${piecePhrase(targets[0].type, targets[0].square)}`);
    }
    const before0 = new Set(hanging(new Chess(fen), me2).map((p) => p.square));
    const now = hanging(g, me2).filter((p) => !before0.has(p.square) || p.square === mv.to);
    if (now.length && forPlayedMove) {
      const p = now.sort((a, b) => VALUE[b.type] - VALUE[a.type])[0];
      notes.push(p.square === mv.to ? `${ART[p.type]} peut \xEAtre pris${p.type === "r" || p.type === "q" ? "e" : ""}` : `laisse ${piecePhrase(p.type, p.square)} sans d\xE9fense`);
    }
  }
  return { san: mv.san, fr: sanFr(mv.san), notes, mate };
}
function commentLine(fen, pv, maxPlies = 6, firstPrevTo = null) {
  const g = new Chess(fen);
  let num = +fen.split(" ")[5];
  let white = fen.split(" ")[1] === "w";
  const parts = [];
  let prevTo = firstPrevTo;
  for (let k = 0; k < Math.min(pv.length, maxPlies); k++) {
    const cur = g.fen();
    const d = describe(cur, pv[k], { prevTo });
    let mv;
    try {
      mv = g.move(uciMove(pv[k]));
    } catch {
      break;
    }
    prevTo = mv.captured ? mv.to : null;
    const prefix = white ? `${num}. ` : k === 0 ? `${num}... ` : "";
    const note = d.notes.length && k < 4 ? ` (${d.notes.join(", ")})` : "";
    parts.push(prefix + d.fr + note);
    if (!white) num++;
    white = !white;
    if (d.mate) break;
  }
  return parts.join(" ");
}
function isSacrifice(fen, uci, prevMove) {
  const before = new Chess(fen);
  let mv;
  try {
    mv = before.move(uciMove(uci));
  } catch {
    return false;
  }
  const moved = VALUE[mv.piece];
  if (mv.piece === "p" || mv.piece === "k") return false;
  const gained = mv.captured ? VALUE[mv.captured] : 0;
  if (moved - gained < 2) return false;
  if (prevMove && prevMove.captured && prevMove.to === mv.to) return false;
  const g = new Chess(before.fen());
  const opp = other(mv.color);
  const defended = g.attackers(mv.to, mv.color).length > 0;
  let att = g.attackers(mv.to, opp).map((s) => g.get(s).type);
  if (defended) att = att.filter((t) => t !== "k");
  if (!att.length) return false;
  const cheapest = Math.min(...att.map((t) => VALUE[t]));
  return !defended || cheapest < moved;
}
function forkTargets(g, sq, me2) {
  const opp = other(me2), piece = g.get(sq);
  if (!piece) return [];
  const out = [];
  for (const p of piecesOf(g, opp)) {
    if (!g.attackers(p.square, me2).includes(sq)) continue;
    const undefended = g.attackers(p.square, opp).length === 0;
    if (p.type === "k" || VALUE[p.type] > VALUE[piece.type] || undefended && p.type !== "p") out.push(p);
  }
  return out;
}
function passTurn(g, color) {
  const f = g.fen().split(" ");
  f[1] = color;
  f[3] = "-";
  try {
    const x = new Chess(f.join(" "));
    return x;
  } catch {
    return null;
  }
}
function trickKind(fen, uci, prevMove) {
  const g = new Chess(fen);
  let mv;
  try {
    mv = g.move(uciMove(uci));
  } catch {
    return null;
  }
  if (prevMove && prevMove.captured && prevMove.to === mv.to) return null;
  const fwd = mv.color === "w" ? 1 : -1;
  if (mv.piece !== "p" && (+mv.to[1] - +mv.from[1]) * fwd < 0) return null;
  if (g.isCheckmate()) return null;
  if (isSacrifice(fen, uci, prevMove)) return "sacrifice";
  const me2 = mv.color;
  if (forkTargets(g, mv.to, me2).length >= 2) return "fourchette";
  if (g.inCheck()) return null;
  const hasMateThreat = (x) => !!x && x.moves({ verbose: true }).some((m) => {
    x.move(m);
    const ok = x.isCheckmate();
    x.undo();
    return ok;
  });
  const hasForkThreat = (x) => !!x && x.moves({ verbose: true }).some((m) => {
    if (m.piece !== "n" && m.piece !== "q" && m.piece !== "b") return false;
    x.move(m);
    const t = forkTargets(x, m.to, me2);
    const safe = x.attackers(m.to, other(me2)).length === 0;
    x.undo();
    return safe && t.length >= 2 && t.some((p) => p.type === "k" || p.type === "q" || p.type === "r");
  });
  const before = passTurn(new Chess(fen), me2), after = passTurn(g, me2);
  if (hasMateThreat(after) && !hasMateThreat(before)) return "mat";
  if (hasForkThreat(after) && !hasForkThreat(before)) return "fourchette";
  return null;
}
function isSacrificeWide(fen, uci, prevMove) {
  if (isSacrifice(fen, uci, prevMove)) return true;
  const before = new Chess(fen);
  let mv;
  try {
    mv = new Chess(fen).move(uciMove(uci));
  } catch {
    return false;
  }
  if (mv.piece === "k") return false;
  const g = new Chess(fen);
  g.move(uciMove(uci));
  if (g.isCheckmate()) return false;
  const was = new Set(hanging(before, mv.color).map((p) => p.square));
  const now = hanging(g, mv.color).filter((p) => p.square !== mv.to && !was.has(p.square));
  const gained = mv.captured ? VALUE[mv.captured] : 0;
  if (g.inCheck()) return false;
  return now.some((p) => VALUE[p.type] >= 5 && VALUE[p.type] - gained >= 3);
}

// web/explain.mjs
var VALUE2 = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
var ART2 = { p: "le pion", n: "le cavalier", b: "le fou", r: "la tour", q: "la dame", k: "le roi" };
var SIDE = { w: "Blancs", b: "Noirs" };
var other2 = (c) => c === "w" ? "b" : "w";
var cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
var BOOK = {
  // ---- premiers coups
  "e4": "Le coup le plus jou\xE9 : le pion prend le centre et ouvre la route \xE0 la dame et au fou f1.",
  "d4": "Le pion prend le centre, et il est d\xE9j\xE0 d\xE9fendu par la dame. Il ouvre aussi la route au fou c1.",
  "c4": "Ouverture anglaise : le pion contr\xF4le d5 depuis le c\xF4t\xE9, sans s'engager tout de suite au centre.",
  "Nf3": "Un coup souple : le cavalier contr\xF4le e5 et d4 et pr\xE9pare le petit roque, sans encore choisir la place des pions.",
  // ---- réponses à 1.e4
  "e4 e5": "Les Noirs prennent eux aussi leur part du centre et emp\xEAchent le pion e4 d'avancer.",
  "e4 c5": "D\xE9fense sicilienne : le pion c5 surveille d4 depuis le c\xF4t\xE9. Les Noirs d\xE9s\xE9quilibrent la position pour jouer le gain.",
  "e4 e6": "D\xE9fense fran\xE7aise : les Noirs pr\xE9parent d5 pour attaquer e4. Le centre est solide, mais le fou c8 sera un peu enferm\xE9.",
  "e4 c6": "D\xE9fense Caro-Kann : pr\xE9pare d5 tout en laissant libre la diagonale du fou c8. Une d\xE9fense tr\xE8s solide.",
  "e4 d5": "D\xE9fense scandinave : les Noirs attaquent le pion e4 d\xE8s le premier coup. Apr\xE8s l'\xE9change en d5, ils reprendront avec la dame ou le cavalier.",
  "e4 Nf6": "D\xE9fense Alekhine : le cavalier attaque e4 et invite les pions blancs \xE0 avancer, pour les attaquer ensuite.",
  "e4 d6": "D\xE9fense Pirc : un coup discret qui pr\xE9pare Cf6 et le fou en g7.",
  "e4 g6": "D\xE9fense moderne : le fou ira en g7 pour viser le centre de loin.",
  // ---- 1.e4 e5
  "e4 e5 Nf3": "Le cavalier se d\xE9veloppe en attaquant le pion e5 : les Noirs doivent s'en occuper.",
  "e4 e5 f4": "Gambit du roi : les Blancs offrent un pion pour d\xE9tourner e5 et ouvrir la colonne f.",
  "e4 e5 Nc3": "Partie viennoise : d\xE9veloppement calme, avec souvent f4 plus tard.",
  "e4 e5 Bc4": "Ouverture du fou : le fou vise tout de suite f7.",
  "e4 e5 Nf3 Nc6": "Le cavalier d\xE9fend e5 tout en se d\xE9veloppant : la r\xE9ponse la plus naturelle.",
  "e4 e5 Nf3 Nf6": "D\xE9fense Petrov : au lieu de d\xE9fendre e5, les Noirs attaquent \xE0 leur tour le pion e4.",
  "e4 e5 Nf3 d6": "D\xE9fense Philidor : e5 est d\xE9fendu par un pion, mais le fou f8 reste un peu passif.",
  "e4 e5 Nf3 d5": "Gambit de l'\xE9l\xE9phant : les Noirs ouvrent le centre et offrent un pion. Risqu\xE9 contre un adversaire qui conna\xEEt la ligne.",
  "e4 e5 Nf3 f5": "Gambit letton : un contre-gambit tr\xE8s risqu\xE9 qui affaiblit le roi noir.",
  "e4 e5 Nf3 Nc6 Bc4": "Partie italienne : le fou vise f7, la case la plus faible du camp noir, d\xE9fendue seulement par le roi.",
  "e4 e5 Nf3 Nc6 Bb5": "Partie espagnole : le fou attaque le cavalier qui d\xE9fend e5, pour faire pression sur ce pion.",
  "e4 e5 Nf3 Nc6 d4": "Partie \xE9cossaise : les Blancs ouvrent le centre tout de suite pour lib\xE9rer leurs pi\xE8ces.",
  "e4 e5 Nf3 Nc6 Nc3": "D\xE9veloppement simple : le cavalier va vers le centre et d\xE9fend e4.",
  "e4 e5 Nf3 Nc6 Bc4 Bc5": "Giuoco piano : le fou noir vise \xE0 son tour f2, la case faible des Blancs.",
  "e4 e5 Nf3 Nc6 Bc4 Nf6": "D\xE9fense des deux cavaliers : les Noirs attaquent e4 au lieu de copier les Blancs.",
  "e4 e5 Nf3 Nc6 Bc4 Be7": "D\xE9fense hongroise : tr\xE8s solide, le fou prot\xE8ge le roi, mais il est moins actif qu'en c5.",
  "e4 e5 Nf3 Nc6 Bc4 Bc5 c3": "Pr\xE9pare d4 pour construire un grand centre, et lib\xE8re c2 et b3 pour le fou.",
  "e4 e5 Nf3 Nc6 Bc4 Bc5 b4": "Gambit Evans : les Blancs offrent un pion. Si Fxb4, c3 chasse le fou avec gain de temps et pr\xE9pare d4.",
  "e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bb6": "Gambit Evans refus\xE9 : le fou se retire sans prendre et garde sa diagonale vers f2.",
  "e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4": "Les Noirs acceptent le pion. Les Blancs vont jouer c3 en chassant le fou.",
  "e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3": "Chasse le fou et pr\xE9pare d4 : les Blancs vont construire un grand centre avec du temps d'avance.",
  "e4 e5 Nf3 Nc6 Bc4 Bc5 d3": "Giuoco pianissimo : plan calme. Les Blancs d\xE9fendent e4 et gardent une structure solide.",
  "e4 e5 Nf3 Nc6 Bc4 Bc5 O-O": "Le roi blanc se met \xE0 l'abri avant d'ouvrir le jeu au centre.",
  "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6": "Attaque e4 au moment o\xF9 les Blancs pr\xE9parent d4.",
  "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4": "Les Blancs ouvrent le centre comme pr\xE9vu.",
  "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3": "Giuoco pianissimo : les Blancs d\xE9fendent e4 et gardent d4 pour plus tard.",
  "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5": "Le cavalier et le fou attaquent f7 ensemble. Les Noirs doivent r\xE9pondre avec pr\xE9cision, en g\xE9n\xE9ral par d5.",
  "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5": "Le bon plan : d5 coupe la diagonale du fou vers f7.",
  "e4 e5 Nf3 Nc6 Bc4 Nf6 d3": "D\xE9fend e4 tranquillement et garde une position solide.",
  "e4 e5 Nf3 Nc6 Bc4 Nf6 d4": "Les Blancs ouvrent le centre tout de suite, souvent en offrant un pion.",
  "e4 e5 Nf3 Nc6 Bb5 a6": "Les Noirs demandent au fou de choisir : reculer ou \xE9changer contre le cavalier.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4": "Le fou recule mais garde la pression sur le cavalier c6, qui d\xE9fend e5.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Bxc6": "Variante d'\xE9change : les Blancs donnent leur fou pour ab\xEEmer les pions noirs (pions doubl\xE9s en colonne c).",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6": "Le cavalier se d\xE9veloppe en attaquant e4.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O": "Les Blancs roquent sans d\xE9fendre e4 : si Cxe4, ils r\xE9cup\xE8rent le pion avec Te1 ou d4.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7": "Partie espagnole ferm\xE9e : les Noirs se d\xE9veloppent et pr\xE9parent leur roque.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1": "La tour d\xE9fend e4, ce qui cr\xE9e une vraie menace : Fxc6 puis Cxe5.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5": "Chasse le fou pour ne plus subir la pression sur le cavalier c6.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3": "Le fou reste sur la diagonale a2-g8, toujours tourn\xE9 vers f7.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6": "Soutient e5 et ouvre la diagonale du fou c8.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O": "Les Noirs roquent et gardent l'id\xE9e de l'attaque Marshall (d5) si les Blancs jouent c3.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O c3": "Pr\xE9pare d4 et garde une case de retraite en c2 pour le fou.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O c3 d5": "Attaque Marshall : les Noirs sacrifient un pion pour lancer une attaque rapide contre le roi blanc.",
  "e4 e5 Nf3 Nc6 Bb5 Nf6": "D\xE9fense berlinoise : les Noirs attaquent e4 tout de suite. Tr\xE8s solide, m\xEAme au plus haut niveau.",
  "e4 e5 Nf3 Nc6 d4 exd4": "Les Noirs prennent : le centre s'ouvre.",
  "e4 e5 Nf3 Nc6 d4 exd4 Nxd4": "Le cavalier reprend le pion et s'installe au centre.",
  "e4 e5 Nf3 Nf6 Nxe5": "Les Blancs prennent e5. Attention : reprendre tout de suite en e4 est une erreur classique \xE0 cause de De2.",
  "e4 e5 Nf3 Nf6 Nxe5 d6": "Le bon coup : chasse d'abord le cavalier avant de reprendre le pion e4.",
  "e4 e5 Nf3 d5 exd5": "Les Blancs prennent le pion offert.",
  "e4 e5 Nf3 d5 exd5 e4": "Le pion attaque le cavalier f3 pour gagner du temps.",
  // ---- Scandinave
  "e4 d5 exd5": "Les Blancs prennent le pion : c'est la r\xE9ponse la plus naturelle.",
  "e4 d5 exd5 Qxd5": "La dame reprend tout de suite. Elle est active, mais Cc3 pourra la chasser avec gain de temps.",
  "e4 d5 exd5 Nf6": "Les Noirs reprendront le pion avec le cavalier plut\xF4t qu'avec la dame, pour ne pas perdre de temps.",
  "e4 d5 exd5 Qxd5 Nc3": "Le cavalier se d\xE9veloppe en attaquant la dame : les Blancs gagnent un temps.",
  "e4 d5 exd5 Qxd5 Nc3 Qa5": "La dame s'abrite en a5, d'o\xF9 elle surveille la diagonale e1-a5 et la case c3.",
  "e4 d5 exd5 Qxd5 Nc3 Qd6": "La dame se replie en d6, une case plus moderne et un peu plus s\xFBre.",
  "e4 d5 exd5 Qxd5 Nc3 Qd8": "La dame rentre \xE0 la maison : solide, mais un peu passif.",
  "e4 d5 exd5 Nf6 d4": "Les Blancs prennent le centre pendant que les Noirs r\xE9cup\xE8rent le pion.",
  "e4 d5 exd5 Nf6 d4 Nxd5": "Le cavalier r\xE9cup\xE8re le pion et s'installe au centre.",
  "e4 d5 exd5 Nf6 c4": "Les Blancs essaient de garder le pion en plus, au prix d'un peu de retard de d\xE9veloppement.",
  "e4 d5 exd5 Nf6 Bb5+": "\xC9chec qui g\xEAne le d\xE9veloppement noir.",
  // ---- Sicilienne
  "e4 c5 Nf3": "Le coup principal : le cavalier pr\xE9pare d4 pour ouvrir le jeu.",
  "e4 c5 Nc3": "Pr\xE9pare une Sicilienne ferm\xE9e, souvent avec g3 et Fg2.",
  "e4 c5 c3": "Variante Alapin : pr\xE9pare d4 pour reprendre avec un pion et garder un grand centre.",
  "e4 c5 Nf3 d6": "Contr\xF4le e5 et pr\xE9pare Cf6.",
  "e4 c5 Nf3 Nc6": "D\xE9veloppe le cavalier en surveillant d4.",
  "e4 c5 Nf3 e6": "Ouvre la diagonale du fou f8 et pr\xE9pare d5.",
  "e4 c5 Nf3 d6 d4": "Les Blancs ouvrent le centre. Ils auront plus d'espace, les Noirs deux pions centraux contre un.",
  "e4 c5 Nf3 d6 d4 cxd4": "\xC9change un pion de l'aile contre un pion central : c'est l'id\xE9e de la Sicilienne.",
  "e4 c5 Nf3 d6 d4 cxd4 Nxd4": "Le cavalier reprend et s'installe au centre.",
  "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6": "Attaque e4 pour obliger les Blancs \xE0 le d\xE9fendre.",
  "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3": "D\xE9fend e4 en d\xE9veloppant une pi\xE8ce.",
  "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6": "Najdorf : contr\xF4le b5 (plus de Cb5 ni Fb5) et pr\xE9pare e5 ou b5.",
  "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6": "Variante du dragon : le fou ira en g7, sur la grande diagonale.",
  "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 Nc6": "Variante classique : d\xE9veloppement naturel qui surveille d4.",
  // ---- Française
  "e4 e6 d4": "Les Blancs prennent tout le centre.",
  "e4 e6 d4 d5": "L'id\xE9e de la fran\xE7aise : attaquer e4.",
  "e4 e6 d4 d5 e5": "Variante d'avance : les Blancs gagnent de l'espace. Les Noirs attaqueront la cha\xEEne de pions avec c5.",
  "e4 e6 d4 d5 Nc3": "D\xE9fend e4 en d\xE9veloppant le cavalier.",
  "e4 e6 d4 d5 Nd2": "Variante Tarrasch : d\xE9fend e4 en \xE9vitant le clouage Fb4.",
  "e4 e6 d4 d5 exd5": "Variante d'\xE9change : position sym\xE9trique et calme.",
  "e4 e6 d4 d5 e5 c5": "Attaque la base de la cha\xEEne de pions blancs, le pion d4.",
  "e4 e6 d4 d5 Nc3 Bb4": "Variante Winawer : le fou cloue le cavalier qui d\xE9fend e4.",
  "e4 e6 d4 d5 Nc3 Nf6": "Attaque e4 une deuxi\xE8me fois.",
  // ---- Caro-Kann
  "e4 c6 d4": "Les Blancs prennent le centre.",
  "e4 c6 d4 d5": "Attaque e4, avec le pion c6 qui soutient d5.",
  "e4 c6 d4 d5 e5": "Variante d'avance : les Blancs gagnent de l'espace. Le fou noir sortira en f5 avant e6.",
  "e4 c6 d4 d5 e5 Bf5": "Le fou sort avant e6, pour ne pas rester enferm\xE9.",
  "e4 c6 d4 d5 Nc3": "D\xE9fend e4 en d\xE9veloppant le cavalier.",
  "e4 c6 d4 d5 Nc3 dxe4": "Les Noirs prennent : le centre se simplifie.",
  "e4 c6 d4 d5 Nc3 dxe4 Nxe4": "Le cavalier reprend et s'installe au centre.",
  "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5": "Variante classique : le fou sort avant e6 en attaquant le cavalier.",
  "e4 c6 d4 d5 exd5 cxd5": "Variante d'\xE9change : structure sym\xE9trique.",
  // ---- 1.d4
  "d4 d5": "Les Noirs prennent leur part du centre et bloquent le pion d4.",
  "d4 Nf6": "Coup souple : le cavalier emp\xEAche e4 et garde beaucoup de plans possibles.",
  "d4 d5 c4": "Gambit dame : les Blancs proposent un pion pour d\xE9tourner d5 du centre. Ce n'est pas un vrai sacrifice : le pion se r\xE9cup\xE8re facilement.",
  "d4 d5 c4 e6": "Gambit dame refus\xE9 : les Noirs soutiennent d5. Tr\xE8s solide, mais le fou c8 est un peu enferm\xE9.",
  "d4 d5 c4 c6": "D\xE9fense slave : soutient d5 en gardant la diagonale du fou c8 libre.",
  "d4 d5 c4 dxc4": "Gambit dame accept\xE9 : les Noirs prennent sans chercher \xE0 garder le pion, pour jouer vite e5 ou c5.",
  "d4 d5 c4 e6 Nc3": "Met la pression sur d5.",
  "d4 d5 c4 e6 Nc3 Nf6": "D\xE9fend d5 une deuxi\xE8me fois en se d\xE9veloppant.",
  "d4 d5 Bf4": "Syst\xE8me de Londres : le fou sort avant e3, pour ne pas rester enferm\xE9.",
  "d4 d5 Nf3": "D\xE9veloppement souple, qui garde le choix entre plusieurs syst\xE8mes.",
  "d4 d5 Bf4 Nf6 e3": "Soutient d4 et ouvre la diagonale du fou f1 : la structure typique du Londres.",
  "d4 Nf6 c4": "Prend de l'espace et surveille d5.",
  "d4 Nf6 c4 g6": "Le fou ira en g7 (est-indienne ou Gr\xFCnfeld).",
  "d4 Nf6 c4 e6": "Pr\xE9pare d5 ou Fb4.",
  "d4 Nf6 c4 e6 Nc3 Bb4": "Nimzo-indienne : le fou cloue le cavalier et surveille e4.",
  "d4 Nf6 Bf4": "Syst\xE8me de Londres : le fou sort avant e3.",
  "d4 Nf6 Nf3": "D\xE9veloppement souple.",
  // ---- 1.c4 / 1.Nf3
  "c4 e5": "Sicilienne invers\xE9e : les Noirs prennent le centre.",
  "c4 Nf6": "D\xE9veloppement souple qui surveille e4 et d5.",
  "Nf3 d5": "Les Noirs prennent le centre.",
  "Nf3 Nf6": "R\xE9ponse sym\xE9trique et souple.",
  // ---- ajouts : 1.e4 e5 divers
  "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4": "Les Noirs prennent : le centre s'ouvre et c'est aux Blancs de reprendre.",
  "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4": "Les Blancs reprennent et obtiennent le grand centre d4-e4 qu'ils voulaient.",
  "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+": "\xC9chec qui oblige les Blancs \xE0 bloquer, car le fou ne pouvait plus rester en c5.",
  "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6": "Soutient e5 et ouvre la diagonale du fou c8 : une position calme et \xE9quilibr\xE9e.",
  "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 a6": "Pr\xE9pare une case de retraite en a7 pour le fou, au cas o\xF9 les Blancs joueraient d4 ou b4.",
  "e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6": "Les Noirs se d\xE9veloppent et attaquent e4.",
  "e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6 d3": "D\xE9fend e4 tranquillement.",
  "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5": "Les Blancs prennent : la diagonale vers f7 reste ouverte.",
  "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5": "Le coup principal : le cavalier attaque le fou c4 au lieu de reprendre en d5, ce qui serait dangereux.",
  "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5": "Reprendre est risqu\xE9 : Cxf7 (le sacrifice \xAB Fegatello \xBB) attaque le roi noir.",
  "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5+": "\xC9chec : le fou garde son pion d5 en plus tout en se mettant \xE0 l'abri.",
  "e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7": "D\xE9veloppement solide, qui pr\xE9pare le roque.",
  "e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Bc5": "Le fou vise f2 depuis sa meilleure case.",
  "e4 e5 Nf3 Nc6 Bc4 Nf6 d4 exd4": "Les Noirs prennent le pion du centre.",
  "e4 e5 Nf3 Nc6 Bc4 Nf6 d4 exd4 O-O": "Gambit : les Blancs roquent d'abord et r\xE9cup\xE9reront le pion plus tard, avec une avance de d\xE9veloppement.",
  "e4 e5 Nf3 Nc6 Bc4 Nf6 d4 exd4 e5": "Le pion chasse le cavalier f6 pour gagner du temps.",
  "e4 e5 Nf3 Nc6 Bc4 Be7 d4": "Les Blancs profitent du fou passif pour ouvrir le centre.",
  "e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5": "Le fou recule en gardant un \u0153il sur c3 et sur la diagonale du roi blanc.",
  "e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Be7": "Retraite solide : le fou prot\xE8ge le roi noir.",
  "e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4": "Les Blancs construisent leur grand centre : c'est le but du gambit.",
  // ---- Espagnole
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 d6": "D\xE9fense Steinitz diff\xE9r\xE9e : soutient e5 sans se laisser enfermer.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Nxe4": "Espagnole ouverte : les Noirs prennent e4 et joueront vite d5 pour garder le pion.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Nxe4 d4": "Les Blancs ouvrent le centre pour attaquer le cavalier avanc\xE9.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3": "Pr\xE9pare d4 et garde la case c2 pour le fou.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O": "Les Noirs roquent : les deux camps ont fini leur d\xE9veloppement de base.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3": "Emp\xEAche Fg4, qui clouerait le cavalier f3 : les Blancs pr\xE9parent d4 en paix.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O a4": "Anti-Marshall : les Blancs attaquent le pion b5 au lieu de jouer c3, pour \xE9viter le gambit d5.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O h3": "Anti-Marshall : un coup utile qui emp\xEAche Fg4 et retarde c3.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O c3 d5 exd5": "Les Blancs acceptent le pion.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O c3 d5 exd5 Nxd5": "Le cavalier reprend : les Noirs vont sacrifier e5 pour ouvrir les lignes vers le roi blanc.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6": "Reprendre vers le centre lib\xE8re la dame et le fou c8 ; les Noirs gardent la paire de fous.",
  "e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O": "Les Blancs roquent : e5 est d\xE9fendu pour l'instant, mais ils le visent.",
  "e4 e5 Nf3 Nc6 Bb5 Nf6 O-O": "Les Blancs roquent sans d\xE9fendre e4 : apr\xE8s Cxe4, ils r\xE9cup\xE9reront le pion.",
  "e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4": "Les Noirs prennent : c'est la Berlinoise principale.",
  "e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4": "Ouvre le centre pour attaquer le cavalier et r\xE9cup\xE9rer le pion.",
  "e4 e5 Nf3 Nc6 Bb5 Nf6 d3": "D\xE9fend e4 tranquillement et \xE9vite les simplifications de la Berlinoise.",
  "e4 e5 Nf3 Nc6 Bb5 Bc5": "D\xE9fense classique : le fou vise f2 depuis sa meilleure case.",
  "e4 e5 Nf3 Nc6 Bb5 d6": "D\xE9fense Steinitz : solide mais un peu passive.",
  "e4 e5 Nf3 Nc6 Bb5 f5": "Gambit Jaenisch (Schliemann) : une contre-attaque risqu\xE9e sur e4.",
  "e4 e5 Nf3 Nc6 Bb5 Nd4": "D\xE9fense Bird : les Noirs \xE9changent le cavalier f3 qui attaque e5.",
  // ---- Écossaise
  "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5": "Le fou attaque le cavalier d4 et vise f2.",
  "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6": "Attaque e4 pour g\xEAner les Blancs.",
  "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3": "D\xE9fend le cavalier d4 en d\xE9veloppant le fou.",
  "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Nxc6": "\xC9change les cavaliers pour enlever un d\xE9fenseur du centre.",
  "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6": "Variante Mieses : les Blancs \xE9changent et r\xE9pondront \xE0 bxc6 par e5.",
  "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6": "Reprendre vers le centre renforce d5, m\xEAme si les pions noirs sont un peu isol\xE9s.",
  "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5": "Chasse le cavalier f6 et gagne de l'espace.",
  "e4 e5 Nf3 Nc6 d4 exd4 Bc4": "Gambit \xE9cossais : les Blancs laissent le pion pour se d\xE9velopper plus vite.",
  "e4 e5 Nf3 Nc6 d4 exd4 c3": "Gambit G\xF6ring : les Blancs offrent un deuxi\xE8me pion pour une grosse avance de d\xE9veloppement.",
  // ---- Petrov, Philidor, gambit du roi, viennoise
  "e4 e5 Nf3 Nf6 Nxe5 d6 Nf3": "Le cavalier recule \xE0 sa case naturelle.",
  "e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4": "Maintenant les Noirs peuvent r\xE9cup\xE9rer le pion e4 sans danger.",
  "e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4": "Les Blancs prennent le centre et vont chasser le cavalier e4.",
  "e4 e5 Nf3 Nf6 d4": "Les Blancs ouvrent le centre au lieu de prendre e5.",
  "e4 e5 Nf3 d6 d4": "Les Blancs attaquent e5 et prennent le centre.",
  "e4 e5 Nf3 d6 d4 exd4": "Les Noirs abandonnent le centre pour lib\xE9rer leurs pi\xE8ces.",
  "e4 e5 Nf3 d6 d4 Nf6": "D\xE9fend e5 indirectement en attaquant e4.",
  "e4 e5 f4 exf4": "Gambit du roi accept\xE9 : les Noirs prennent et essaieront souvent de garder le pion avec g5.",
  "e4 e5 f4 exf4 Nf3": "Emp\xEAche Dh4+ et pr\xE9pare d4 : les Blancs veulent un grand centre.",
  "e4 e5 f4 exf4 Nf3 g5": "Les Noirs d\xE9fendent le pion f4, au prix d'un roque affaibli.",
  "e4 e5 f4 exf4 Nf3 d5": "Contre-attaque au centre : les Noirs rendent le pion pour se d\xE9velopper.",
  "e4 e5 f4 Bc5": "Gambit du roi refus\xE9 : le fou emp\xEAche le petit roque blanc en contr\xF4lant g1.",
  "e4 e5 f4 d5": "Contre-gambit Falkbeer : les Noirs r\xE9pondent \xE0 l'attaque par une contre-attaque au centre.",
  "e4 e5 Nc3 Nf6": "Attaque e4 et se d\xE9veloppe.",
  "e4 e5 Nc3 Nc6": "D\xE9veloppement sym\xE9trique qui d\xE9fend e5.",
  "e4 e5 Nc3 Nf6 f4": "Gambit viennois : les Blancs attaquent e5 pour ouvrir la colonne f.",
  "e4 e5 Nc3 Nf6 Bc4": "Le fou vise f7.",
  "e4 e5 Nc3 Nf6 f4 d5": "La meilleure r\xE9ponse : les Noirs ouvrent le centre au lieu de prendre f4.",
  "e4 e5 Bc4 Nf6": "Attaque e4 tout de suite.",
  "e4 e5 Nf3 Nc6 Nc3 Nf6": "Partie des quatre cavaliers : position sym\xE9trique et solide.",
  "e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5": "Quatre cavaliers espagnole : le fou fait pression sur le cavalier c6.",
  "e4 e5 Nf3 Nc6 Nc3 Nf6 d4": "Variante \xE9cossaise des quatre cavaliers : les Blancs ouvrent le centre.",
  "e4 e5 Nf3 Nc6 c3": "Ouverture Ponziani : pr\xE9pare d4 pour un grand centre.",
  "e4 e5 Qh5": "Sortie pr\xE9coce de la dame : elle attaque e5 et vise f7, mais elle pourra \xEAtre chass\xE9e avec gain de temps.",
  "e4 e5 Qh5 Nc6": "D\xE9fend e5 en se d\xE9veloppant.",
  "e4 e5 Qh5 Nc6 Bc4": "Menace Dxf7 mat : il faut prot\xE9ger f7.",
  "e4 e5 Qh5 Nc6 Bc4 g6": "Bloque la dame et la chasse : la bonne d\xE9fense contre le \xAB coup du berger \xBB.",
  "e4 e5 Qh5 Nc6 Bc4 g6 Qf3": "La dame menace encore f7.",
  "e4 e5 Qh5 Nc6 Bc4 g6 Qf3 Nf6": "D\xE9fend f7 en bloquant la dame, tout en d\xE9veloppant le cavalier.",
  // ---- Sicilienne
  "e4 c5 Nf3 Nc6 d4": "Les Blancs ouvrent le centre.",
  "e4 c5 Nf3 Nc6 d4 cxd4": "\xC9change un pion de l'aile contre un pion central.",
  "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4": "Le cavalier reprend et s'installe au centre.",
  "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6": "Attaque e4.",
  "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6": "Dragon acc\xE9l\xE9r\xE9 : le fou ira en g7 sans perdre de temps avec d6.",
  "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 e5": "Variante Kalashnikov : chasse le cavalier, au prix d'un trou en d5.",
  "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5": "Variante Svechnikov : chasse le cavalier avec gain de temps. La case d5 devient faible, mais les Noirs ont un jeu tr\xE8s actif.",
  "e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 d6": "Variante classique.",
  "e4 c5 Nf3 Nc6 Bb5": "Variante Rossolimo : le fou s'occupe du cavalier c6 qui surveille d4.",
  "e4 c5 Nf3 d6 Bb5+": "Variante Moscou : \xE9chec pour \xE9changer les fous et se d\xE9velopper vite.",
  "e4 c5 Nf3 e6 d4": "Les Blancs ouvrent le centre.",
  "e4 c5 Nf3 e6 d4 cxd4 Nxd4": "Le cavalier reprend au centre.",
  "e4 c5 Nf3 e6 d4 cxd4 Nxd4 a6": "Variante Kan : contr\xF4le b5 et garde beaucoup de souplesse.",
  "e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6": "Variante Taimanov : le cavalier d\xE9fie celui de d4.",
  "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 e6": "Scheveningen : les pions d6 et e6 forment un petit centre solide.",
  "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3": "Attaque anglaise : les Blancs pr\xE9parent f3, Dd2 et le grand roque, puis l'avance des pions g et h.",
  "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5": "Le fou cloue le cavalier f6 qui d\xE9fend d5 et e4.",
  "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2": "Variante classique : d\xE9veloppement calme, suivi du petit roque.",
  "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5": "Chasse le cavalier d4 et gagne de l'espace, en laissant la case d5 aux Blancs.",
  "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e5": "Chasse le cavalier d4 : le pion d6 devient un peu faible, mais les Noirs ont de l'espace.",
  "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3": "Attaque yougoslave : les Blancs pr\xE9parent f3, Dd2 et une attaque sur le roi.",
  "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7": "Le fou du dragon s'installe sur la grande diagonale : c'est sa pi\xE8ce la plus forte.",
  "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3": "Emp\xEAche Cg4, qui chasserait le fou e3, et soutient e4.",
  "e4 c5 c3 d5": "Attaque e4 tout de suite.",
  "e4 c5 c3 Nf6": "Attaque e4 pour g\xEAner la pr\xE9paration de d4.",
  "e4 c5 c3 Nf6 e5": "Chasse le cavalier, qui ira en d5.",
  "e4 c5 Nc3 Nc6": "D\xE9veloppement naturel.",
  "e4 c5 Nc3 Nc6 g3": "Sicilienne ferm\xE9e : le fou ira en g2.",
  "e4 c5 Nc3 Nc6 f4": "Attaque Grand Prix : les Blancs pr\xE9parent une attaque \xE0 l'aile roi.",
  "e4 c5 d4": "Les Blancs ouvrent tout de suite le centre.",
  "e4 c5 d4 cxd4": "Les Noirs prennent le pion.",
  "e4 c5 d4 cxd4 c3": "Gambit Morra : les Blancs offrent un pion pour une avance de d\xE9veloppement.",
  "e4 c5 b4": "Gambit de l'aile : les Blancs offrent un pion pour d\xE9tourner c5.",
  // ---- Française / Caro-Kann (suite)
  "e4 e6 d4 d5 e5 c5 c3": "Soutient le pion d4 attaqu\xE9 : la cha\xEEne de pions c3-d4-e5 reste solide.",
  "e4 e6 d4 d5 e5 c5 c3 Nc6": "Ajoute un attaquant sur d4.",
  "e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3": "Ajoute un d\xE9fenseur de d4.",
  "e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6": "La dame attaque d4 et b2 : d4 est attaqu\xE9 trois fois.",
  "e4 e6 d4 d5 Nc3 Nf6 Bg5": "Cloue le cavalier qui attaque e4.",
  "e4 e6 d4 d5 Nc3 Nf6 e5": "Chasse le cavalier et gagne de l'espace.",
  "e4 e6 d4 d5 Nc3 dxe4": "Variante Rubinstein : les Noirs \xE9changent le pion central pour une position solide.",
  "e4 e6 d4 d5 Nc3 Bb4 e5": "Gagne de l'espace et ferme le centre.",
  "e4 e6 d4 d5 Nc3 Bb4 e5 c5": "Attaque la base de la cha\xEEne de pions blancs.",
  "e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3": "Demande au fou de choisir : prendre en c3 ou reculer.",
  "e4 e6 d4 d5 Nd2 c5": "Attaque le centre blanc tout de suite.",
  "e4 e6 d4 d5 Nd2 Nf6": "Attaque e4 : les Blancs vont r\xE9pondre e5.",
  "e4 e6 d4 d5 exd5 exd5": "Reprise sym\xE9trique : le fou c8 est lib\xE9r\xE9.",
  "e4 e6 d3": "Attaque est-indienne : les Blancs \xE9vitent la lutte au centre et pr\xE9parent g3, Fg2, Cf3.",
  "e4 c6 d4 d5 e5 Bf5 Nf3": "D\xE9veloppement calme, qui pr\xE9pare Fe2 et le roque.",
  "e4 c6 d4 d5 e5 Bf5 Nf3 e6": "Le fou est dehors : les Noirs peuvent maintenant jouer e6 sans l'enfermer.",
  "e4 c6 d4 d5 e5 Bf5 Nc3": "Pr\xE9pare g4 pour chasser le fou f5.",
  "e4 c6 d4 d5 e5 c5": "Attaque tout de suite la base de la cha\xEEne de pions blancs.",
  "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3": "Le cavalier chasse le fou.",
  "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6": "Le fou recule en restant sur une bonne diagonale.",
  "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4": "Menace h5 pour chasser ou enfermer le fou.",
  "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6": "Garde une case de retraite en h7 pour le fou.",
  "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7": "Pr\xE9pare Cgf6 sans laisser ab\xEEmer les pions.",
  "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6": "D\xE9fie le cavalier central : apr\xE8s l'\xE9change, un pion noir sera doubl\xE9.",
  "e4 c6 d4 d5 exd5 cxd5 c4": "Attaque Panov : les Blancs attaquent d5 et visent un jeu actif avec un pion isol\xE9.",
  "e4 c6 d4 d5 exd5 cxd5 Bd3": "Variante d'\xE9change : le fou se place bien et emp\xEAche Ff5.",
  "e4 c6 Nc3 d5": "Attaque e4.",
  "e4 c6 Nc3 d5 Nf3": "Variante des deux cavaliers : d\xE9veloppement rapide.",
  // ---- Scandinave (suite)
  "e4 d5 exd5 Qxd5 Nc3 Qa5 d4": "Les Blancs prennent le centre.",
  "e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6": "D\xE9veloppe le cavalier, qui prot\xE8ge aussi le roi.",
  "e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3": "D\xE9veloppement naturel.",
  "e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 Bf5": "Le fou sort avant e6, pour ne pas rester enferm\xE9.",
  "e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6": "Pr\xE9pare une case de retraite en c7 pour la dame et contr\xF4le d5.",
  "e4 d5 exd5 Qxd5 Nc3 Qa5 d4 c6": "Pr\xE9pare une case de retraite en c7 pour la dame.",
  "e4 d5 exd5 Qxd5 Nc3 Qa5 Bc4": "Le fou vise f7.",
  "e4 d5 exd5 Qxd5 Nc3 Qd6 d4": "Les Blancs prennent le centre.",
  "e4 d5 exd5 Qxd5 Nc3 Qd6 d4 Nf6": "D\xE9veloppe le cavalier.",
  "e4 d5 exd5 Qxd5 Nf3": "D\xE9veloppement simple, sans chasser tout de suite la dame.",
  "e4 d5 exd5 Qxd5 d4": "Les Blancs prennent le centre avant de chasser la dame.",
  "e4 d5 e5": "Les Blancs gagnent de l'espace au lieu de prendre.",
  "e4 d5 Nc3": "D\xE9fend e4 : les Noirs peuvent prendre ou jouer d4.",
  "e4 d5 exd5 Nf6 d4 Nxd5 Nf3": "D\xE9veloppement naturel.",
  "e4 d5 exd5 Nf6 d4 Nxd5 c4": "Chasse le cavalier et prend de l'espace.",
  "e4 d5 exd5 Nf6 d4 Bg4": "Variante portugaise : le fou g\xEAne la dame blanche et clouera un futur cavalier f3.",
  // ---- Alekhine / Pirc / moderne
  "e4 Nf6 e5": "Chasse le cavalier et gagne de l'espace.",
  "e4 Nf6 e5 Nd5": "Le cavalier s'installe au centre.",
  "e4 Nf6 e5 Nd5 d4": "Les Blancs construisent un grand centre.",
  "e4 Nf6 e5 Nd5 d4 d6": "Attaque le pion e5 : les Noirs vont miner le centre blanc.",
  "e4 Nf6 Nc3": "D\xE9fend e4 en d\xE9veloppant le cavalier.",
  "e4 d6 d4": "Les Blancs prennent tout le centre.",
  "e4 d6 d4 Nf6": "Attaque e4.",
  "e4 d6 d4 Nf6 Nc3": "D\xE9fend e4.",
  "e4 d6 d4 Nf6 Nc3 g6": "Le fou ira en g7 pour viser le centre.",
  "e4 g6 d4": "Les Blancs prennent le centre.",
  "e4 g6 d4 Bg7": "Le fou vise d4 sur la grande diagonale.",
  "e4 b6": "D\xE9fense Owen : le fou ira en b7 pour attaquer e4.",
  "e4 Nc6": "D\xE9fense Nimzowitsch : un d\xE9veloppement original qui vise d4 et e5.",
  // ---- 1.d4 (suite)
  "d4 d5 c4 e6 Nc3 Nf6 Bg5": "Cloue le cavalier qui d\xE9fend d5.",
  "d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7": "D\xE9fait le clouage en se d\xE9veloppant.",
  "d4 d5 c4 e6 Nc3 Nf6 Nf3": "D\xE9veloppement naturel.",
  "d4 d5 c4 e6 Nc3 Nf6 cxd5": "Variante d'\xE9change : les Blancs fixent la structure de pions noirs.",
  "d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5": "Reprise avec le pion : le fou c8 est lib\xE9r\xE9.",
  "d4 d5 c4 e6 Nc3 Be7": "D\xE9veloppement souple qui \xE9vite le clouage Fg5.",
  "d4 d5 c4 e6 Nc3 c5": "D\xE9fense Tarrasch : les Noirs acceptent un pion isol\xE9 pour un jeu actif.",
  "d4 d5 c4 e6 Nf3": "D\xE9veloppement naturel.",
  "d4 d5 c4 e6 Nf3 Nf6": "D\xE9fend d5.",
  "d4 d5 c4 c6 Nf3": "D\xE9veloppement naturel.",
  "d4 d5 c4 c6 Nf3 Nf6": "D\xE9fend d5 en se d\xE9veloppant.",
  "d4 d5 c4 c6 Nf3 Nf6 Nc3": "Met encore plus de pression sur d5.",
  "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4": "Slave principale : les Noirs prennent, et ils pourront jouer Ff5 ou b5.",
  "d4 d5 c4 c6 Nf3 Nf6 Nc3 e6": "Semi-slave : solide, en pr\xE9parant dxc4 et b5 au bon moment.",
  "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4": "Emp\xEAche b5, qui garderait le pion c4.",
  "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5": "Le fou sort avant e6.",
  "d4 d5 c4 c6 cxd5": "Variante d'\xE9change.",
  "d4 d5 c4 c6 cxd5 cxd5": "Structure sym\xE9trique.",
  "d4 d5 c4 dxc4 Nf3": "Emp\xEAche e5 et se d\xE9veloppe : les Blancs r\xE9cup\xE9reront le pion c4 plus tard.",
  "d4 d5 c4 dxc4 e4": "Les Blancs prennent tout le centre tout de suite.",
  "d4 d5 c4 dxc4 e3": "Pr\xE9pare Fxc4 pour r\xE9cup\xE9rer le pion en se d\xE9veloppant.",
  "d4 d5 c4 dxc4 Nf3 Nf6": "D\xE9veloppement naturel.",
  "d4 d5 c4 dxc4 Nf3 Nf6 e3": "Pr\xE9pare Fxc4.",
  "d4 d5 c4 dxc4 Nf3 Nf6 e3 e6": "Ouvre la diagonale du fou f8.",
  "d4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4": "Le fou r\xE9cup\xE8re le pion en se d\xE9veloppant.",
  "d4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5": "Attaque le centre blanc.",
  "d4 d5 c4 e5": "Contre-gambit Albin : les Noirs offrent un pion pour un jeu actif.",
  "d4 d5 c4 Nc6": "D\xE9fense Tchigorine : d\xE9veloppement original qui met la pression sur d4.",
  "d4 d5 Bf4 Nf6": "D\xE9veloppement naturel.",
  "d4 d5 Bf4 c5": "Attaque d4 tout de suite : la r\xE9ponse la plus active contre le Londres.",
  "d4 d5 Bf4 Nf6 e3 e6": "Ouvre la diagonale du fou f8.",
  "d4 d5 Bf4 Nf6 e3 c5": "Attaque d4.",
  "d4 d5 Bf4 Nf6 e3 e6 Nf3": "D\xE9veloppement naturel du Londres.",
  "d4 d5 Bf4 Nf6 e3 e6 Nd2": "Le cavalier va en d2 pour soutenir e4 et garder c3 pour le pion.",
  "d4 d5 Bf4 Nf6 e3 e6 Nf3 c5": "Attaque d4.",
  "d4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3": "Soutient d4 : la structure typique du Londres, tr\xE8s solide.",
  "d4 d5 Bf4 Nf6 e3 e6 Nf3 Bd6": "Propose l'\xE9change des fous pour enlever le fou actif des Blancs.",
  "d4 d5 Bf4 Nf6 e3 e6 Nf3 Bd6 Bg3": "Garde le fou : si les Noirs prennent, la colonne h s'ouvre pour la tour blanche.",
  "d4 d5 Nf3 Nf6": "D\xE9veloppement naturel.",
  "d4 d5 Nf3 Nf6 c4": "Transpose vers le gambit dame.",
  "d4 d5 Nf3 Nf6 Bf4": "Syst\xE8me de Londres.",
  "d4 d5 Nf3 Nf6 e3": "Syst\xE8me Colle : tr\xE8s solide, les Blancs pr\xE9pareront Fd3, O-O et e4.",
  "d4 d5 e4": "Gambit Blackmar-Diemer : les Blancs offrent un pion pour ouvrir le jeu.",
  "d4 d5 Nc3": "Pr\xE9pare e4 ou Fg5.",
  "d4 Nf6 c4 g6 Nc3": "Surveille e4 et d5.",
  "d4 Nf6 c4 g6 Nc3 Bg7": "Le fou s'installe sur la grande diagonale.",
  "d4 Nf6 c4 g6 Nc3 d5": "D\xE9fense Gr\xFCnfeld : les Noirs laissent les Blancs prendre le centre pour l'attaquer ensuite.",
  "d4 Nf6 c4 g6 Nc3 d5 cxd5": "Les Blancs prennent : ils vont construire un grand centre.",
  "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5": "Le cavalier reprend au centre.",
  "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4": "Chasse le cavalier et prend tout le centre.",
  "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3": "\xC9change les cavaliers : les Blancs reprendront avec un pion.",
  "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3": "Les Blancs ont un grand centre ; les Noirs vont l'attaquer avec Fg7 et c5.",
  "d4 Nf6 c4 g6 Nc3 Bg7 e4": "Les Blancs prennent tout le centre.",
  "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6": "Est-indienne : les Noirs laissent le centre aux Blancs et pr\xE9parent e5.",
  "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3": "Variante classique.",
  "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O": "Les Noirs mettent le roi \xE0 l'abri.",
  "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2": "D\xE9veloppement calme, avant le roque.",
  "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5": "La pouss\xE9e typique de l'est-indienne : les Noirs attaquent d4.",
  "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O": "Les Blancs roquent.",
  "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6": "Ajoute un attaquant sur d4 : les Blancs vont souvent avancer d5.",
  "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5": "Ferme le centre en chassant le cavalier : les Blancs attaqueront \xE0 l'aile dame, les Noirs \xE0 l'aile roi.",
  "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3": "Variante S\xE4misch : soutient e4 et pr\xE9pare Fe3, Dd2.",
  "d4 Nf6 c4 e6 Nc3 Bb4 e3": "Variante Rubinstein : solide, pr\xE9pare Fd3 et Ce2.",
  "d4 Nf6 c4 e6 Nc3 Bb4 Qc2": "Variante classique : la dame pourra reprendre en c3 sans pions doubl\xE9s.",
  "d4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O": "Les Noirs roquent.",
  "d4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O a3": "Demande au fou de choisir.",
  "d4 Nf6 c4 e6 Nf3": "\xC9vite la Nimzo-indienne.",
  "d4 Nf6 c4 e6 Nf3 b6": "D\xE9fense ouest-indienne : le fou ira en b7 pour contr\xF4ler e4.",
  "d4 Nf6 c4 e6 Nf3 d5": "Transpose dans le gambit dame refus\xE9.",
  "d4 Nf6 c4 e6 Nf3 Bb4+": "D\xE9fense Bogo-indienne : un \xE9chec qui g\xEAne le d\xE9veloppement blanc.",
  "d4 Nf6 c4 e6 g3": "Ouverture catalane : le fou g2 fera pression sur d5 et sur l'aile dame.",
  "d4 Nf6 c4 e6 g3 d5": "Les Noirs prennent le centre.",
  "d4 Nf6 c4 e6 g3 d5 Bg2": "Le fou s'installe sur la grande diagonale.",
  "d4 Nf6 c4 c5": "D\xE9fense Benoni : les Noirs attaquent d4 tout de suite.",
  "d4 Nf6 c4 c5 d5": "Gagne de l'espace et ferme le centre.",
  "d4 Nf6 c4 c5 d5 b5": "Gambit Benko : les Noirs offrent un pion pour ouvrir les colonnes a et b.",
  "d4 Nf6 c4 c5 d5 e6": "Benoni moderne : les Noirs ouvrent le centre.",
  "d4 Nf6 Bf4 d5": "Les Noirs prennent le centre.",
  "d4 Nf6 Bf4 g6": "Le fou ira en g7.",
  "d4 Nf6 Bf4 c5": "Attaque d4 tout de suite.",
  "d4 Nf6 Bg5": "Attaque Trompowsky : le fou menace de prendre le cavalier et d'ab\xEEmer les pions noirs.",
  "d4 Nf6 Bg5 Ne4": "Le cavalier \xE9vite l'\xE9change et attaque le fou.",
  "d4 Nf6 Nf3 g6": "Le fou ira en g7.",
  "d4 Nf6 Nf3 d5": "Les Noirs prennent le centre.",
  "d4 Nf6 Nf3 e6": "Pr\xE9pare d5 ou b6.",
  "d4 f5": "D\xE9fense hollandaise : les Noirs contr\xF4lent e4 et pr\xE9parent une attaque \xE0 l'aile roi.",
  "d4 f5 g3": "Le fou ira en g2 pour viser le centre et l'aile dame.",
  "d4 f5 c4": "Prend de l'espace.",
  "d4 f5 Bg5": "Le fou vise e7 et g\xEAne le d\xE9veloppement noir.",
  "d4 e6": "Un coup souple qui peut mener \xE0 la fran\xE7aise ou au gambit dame.",
  "d4 c5": "Benoni ancienne : les Noirs attaquent d4.",
  "d4 g6": "Le fou ira en g7 pour viser d4.",
  "d4 d6": "Pr\xE9pare e5 ou Cf6.",
  "d4 e5": "Gambit Englund : un gambit risqu\xE9 ; les Blancs gardent le pion avec un bon jeu.",
  // ---- 1.c4 / 1.Nf3 (suite)
  "c4 e5 Nc3": "Surveille d5 et e4.",
  "c4 e5 Nc3 Nf6": "D\xE9veloppement naturel.",
  "c4 e5 Nc3 Nc6": "D\xE9fend e5 en se d\xE9veloppant.",
  "c4 e5 g3": "Le fou ira en g2 pour viser d5 et b7.",
  "c4 e5 Nc3 Nf6 g3": "Le fou ira en g2.",
  "c4 e5 Nc3 Nf6 Nf3": "Quatre cavaliers anglais : les Blancs attaquent e5.",
  "c4 c5": "Anglaise sym\xE9trique : les Noirs copient et contr\xF4lent d4.",
  "c4 c5 Nc3": "Surveille d5.",
  "c4 c5 Nf3": "D\xE9veloppement naturel.",
  "c4 e6": "Pr\xE9pare d5.",
  "c4 c6": "Pr\xE9pare d5, comme une Caro-Kann invers\xE9e.",
  "c4 g6": "Le fou ira en g7.",
  "c4 Nf6 Nc3": "Surveille d5 et e4.",
  "c4 Nf6 Nc3 e5": "Les Noirs prennent le centre.",
  "c4 Nf6 Nc3 g6": "Le fou ira en g7.",
  "c4 Nf6 g3": "Le fou ira en g2.",
  "Nf3 d5 g3": "Le fou ira en g2 : syst\xE8me R\xE9ti ou attaque est-indienne.",
  "Nf3 d5 c4": "Ouverture R\xE9ti : les Blancs attaquent d5 depuis le c\xF4t\xE9.",
  "Nf3 d5 d4": "Transpose vers les ouvertures du pion dame.",
  "Nf3 Nf6 c4": "Ouverture anglaise.",
  "Nf3 Nf6 g3": "Le fou ira en g2.",
  "Nf3 c5": "Les Noirs contr\xF4lent d4.",
  "Nf3 g6": "Le fou ira en g7.",
  "Nf3 f5": "D\xE9fense hollandaise contre 1.Cf3.",
  // ---- autres premiers coups
  "g3": "Le fou ira en g2, sur la grande diagonale.",
  "b3": "Ouverture Larsen : le fou ira en b2 pour viser e5.",
  "f4": "Ouverture Bird : contr\xF4le e5 et pr\xE9pare une attaque \xE0 l'aile roi.",
  "Nc3": "Ouverture Van Geet : d\xE9veloppe le cavalier et vise d5 et e4.",
  "b4": "Ouverture polonaise : prend de l'espace \xE0 l'aile dame ; le fou ira en b2.",
  "e3": "Un coup discret qui ouvre la diagonale du fou f1.",
  "d3": "Un coup discret qui ouvre la diagonale du fou c1.",
  "g4": "Ouverture Grob : tr\xE8s risqu\xE9e, elle affaiblit le roi blanc.",
  "a3": "Un coup d'attente qui contr\xF4le b4.",
  "h3": "Un coup d'attente qui contr\xF4le g4.",
  "c3": "Un coup discret qui pr\xE9pare d4.",
  "Nh3": "Le cavalier sort sur le bord : il sera moins actif qu'en f3.",
  "f3": "Un mauvais coup : il affaiblit le roi blanc et prend la case f3 au cavalier."
};
var DIRS = { b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], r: [[1, 0], [-1, 0], [0, 1], [0, -1]] };
DIRS.q = [...DIRS.b, ...DIRS.r];
var sqName = (f, r) => "abcdefgh"[f] + (r + 1);
var fr = (sq) => [sq.charCodeAt(0) - 97, +sq[1] - 1];
function pinBy(g, sq) {
  const p = g.get(sq);
  if (!p || !DIRS[p.type]) return null;
  const [f0, r0] = fr(sq);
  for (const [df, dr] of DIRS[p.type]) {
    let f = f0 + df, r = r0 + dr, first = null;
    while (f >= 0 && f < 8 && r >= 0 && r < 8) {
      const q = g.get(sqName(f, r));
      if (q) {
        if (q.color === p.color) break;
        if (!first) first = { ...q, square: sqName(f, r) };
        else {
          if (first.type !== "k" && (q.type === "k" || VALUE2[q.type] > VALUE2[first.type])) return { pinned: first, behind: q };
          break;
        }
      }
      f += df;
      r += dr;
    }
  }
  return null;
}
function reach(g, sq, color) {
  const fen = g.fen().split(" ");
  fen[1] = color;
  fen[3] = "-";
  try {
    return new Chess(fen.join(" ")).moves({ square: sq }).length;
  } catch {
    return 0;
  }
}
function piecesOf2(g, color) {
  const out = [];
  for (const row of g.board()) for (const p of row) if (p && p.color === color) out.push(p);
  return out;
}
function facts(fen, uci, prevUci = null) {
  const before = new Chess(fen);
  let mv;
  try {
    mv = before.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  } catch {
    return [];
  }
  const g = new Chess(before.fen());
  const b0 = new Chess(fen);
  const me2 = mv.color, opp = other2(me2);
  const ply = (+fen.split(" ")[5] - 1) * 2 + (me2 === "b" ? 1 : 0);
  const out = [];
  const add = (prio, text) => out.push({ prio, text });
  if (g.isCheckmate()) return ["fait \xE9chec et mat"];
  if (mv.san.startsWith("O-O-O")) add(9, "met le roi \xE0 l'abri du c\xF4t\xE9 de la dame, et la tour arrive directement au centre");
  else if (mv.san.startsWith("O-O")) add(9, "met le roi \xE0 l'abri et rapproche la tour du centre");
  if (mv.captured) {
    const sqC = mv.flags.includes("e") ? mv.to[0] + mv.from[1] : mv.to;
    const recapture = prevUci && prevUci.slice(2, 4) === mv.to;
    const defended = b0.attackers(sqC, opp).length > 0;
    if (recapture) add(10, `reprend ${ART2[mv.captured]} en ${sqC} : l'\xE9change est \xE9quilibr\xE9`);
    else if (!defended) add(10, `prend ${ART2[mv.captured]} en ${sqC} gratuitement`);
    else if (VALUE2[mv.captured] > VALUE2[mv.piece]) add(10, `prend ${ART2[mv.captured]} en ${sqC} : il gagne du mat\xE9riel`);
    else add(10, `prend ${ART2[mv.captured]} en ${sqC}`);
  }
  if (g.inCheck()) add(8, "donne \xE9chec");
  const targets = [];
  for (const p of piecesOf2(g, opp)) {
    if (p.type === "k") continue;
    if (!g.attackers(p.square, me2).includes(mv.to)) continue;
    const undefended = g.attackers(p.square, opp).length === 0;
    const worth = VALUE2[p.type] > VALUE2[mv.piece] || undefended || p.type === "p" && mv.piece === "p";
    if (worth) targets.push({ ...p, undefended });
  }
  const safe = g.attackers(mv.to, opp).length === 0 || g.attackers(mv.to, me2).length > 0 && !g.attackers(mv.to, opp).some((s) => VALUE2[g.get(s).type] < VALUE2[mv.piece]);
  const big = targets.filter((t) => t.type !== "p");
  if (big.length >= 2 && safe) add(9, `fait une fourchette : il attaque ${big.slice(0, 2).map((t) => `${ART2[t.type]} en ${t.square}`).join(" et ")}`);
  else if (targets.length && (safe || mv.piece === "p")) {
    const t = targets.sort((a, b) => VALUE2[b.type] - VALUE2[a.type])[0];
    if (t.type === "p" && mv.piece === "p" && ["d4", "e4", "d5", "e5", "c4", "c5", "f4", "f5"].includes(t.square)) add(7, `attaque le pion ${t.square} pour lui disputer le centre`);
    else add(t.type === "q" ? 8 : 7, `attaque ${ART2[t.type]} en ${t.square}${t.undefended && t.type !== "p" ? `, qui n'est pas d\xE9fendu${t.type === "q" || t.type === "r" ? "e" : ""}` : ""}`);
  }
  const pin = pinBy(g, mv.to);
  if (pin && pin.pinned.type !== "p") add(8, `cloue ${ART2[pin.pinned.type]} en ${pin.pinned.square} ${pin.behind.type === "k" ? "sur le roi : il ne peut plus bouger" : `sur ${ART2[pin.behind.type]}`}`);
  const wasAttacked = b0.attackers(mv.from, opp).length > 0;
  const wasLoose = wasAttacked && (b0.attackers(mv.from, me2).length === 0 || b0.attackers(mv.from, opp).some((s) => VALUE2[b0.get(s).type] < VALUE2[mv.piece]));
  if (!mv.captured && wasLoose && mv.piece !== "p" && g.attackers(mv.to, opp).length === 0) add(8, `met ${ART2[mv.piece]} \xE0 l'abri`);
  for (const p of piecesOf2(g, me2)) {
    if (p.square === mv.to || p.type === "k") continue;
    if (b0.attackers(p.square, opp).length && !b0.attackers(p.square, me2).length && g.attackers(p.square, me2).includes(mv.to)) {
      add(7, `d\xE9fend ${ART2[p.type]} en ${p.square}, qui \xE9tait attaqu\xE9${p.type === "r" || p.type === "q" ? "e" : ""}`);
      break;
    }
  }
  if (mv.piece === "p" && !mv.captured && ["d4", "e4", "d5", "e5"].includes(mv.to)) add(6, "occupe le centre");
  const home2 = me2 === "w" ? "1" : "8";
  if ((mv.piece === "n" || mv.piece === "b") && mv.from[1] === home2) {
    const central = ["c3", "f3", "c6", "f6", "d2", "e2", "d7", "e7"].includes(mv.to) || "cdef".includes(mv.to[0]);
    add(5, `d\xE9veloppe ${ART2[mv.piece]}${mv.piece === "n" && central ? " vers le centre" : ""}`);
  }
  if (mv.piece === "p") {
    const fianchetto = ["g3", "b3", "g6", "b6"].includes(mv.to);
    for (const p of piecesOf2(g, me2).sort((a, b) => (a.type === "b" ? 0 : 1) - (b.type === "b" ? 0 : 1))) {
      if (p.type !== "b" && p.type !== "q") continue;
      if (fianchetto && p.type === "b") continue;
      const gain = reach(g, p.square, me2) - reach(b0, p.square, me2);
      if (gain >= 2) {
        add(4, p.type === "b" ? `ouvre la diagonale du fou ${p.square}` : "ouvre une route \xE0 la dame");
        break;
      }
    }
  }
  const castleSide = (gg) => {
    const f = gg.fen().split(" ");
    f[1] = me2;
    try {
      return new Chess(f.join(" ")).moves({ verbose: true }).some((m) => m.san === "O-O");
    } catch {
      return false;
    }
  };
  if (!mv.san.startsWith("O-O") && mv.piece !== "k" && mv.piece !== "r" && !castleSide(b0) && castleSide(g)) add(4, "pr\xE9pare le petit roque");
  if (mv.piece === "p" && ["g3", "b3", "g6", "b6"].includes(mv.to)) {
    const bsq = { g3: "f1", b3: "c1", g6: "f8", b6: "c8" }[mv.to];
    if (g.get(bsq)?.type === "b") add(5, `pr\xE9pare le fianchetto : le fou ${bsq} viendra en ${mv.to[0]}${me2 === "w" ? "2" : "7"}, sur la grande diagonale`);
  }
  if (mv.piece === "p" && !mv.captured) {
    const dir = me2 === "w" ? 1 : -1;
    const [f, r] = fr(mv.to);
    for (const df of [-1, 1]) {
      if (f + df < 0 || f + df > 7) continue;
      const sq = sqName(f + df, r + dir);
      const fenO = g.fen().split(" ");
      fenO[1] = opp;
      fenO[3] = "-";
      let movers = [];
      try {
        movers = new Chess(fenO.join(" ")).moves({ verbose: true }).filter((m) => m.to === sq && (m.piece === "n" || m.piece === "b" || m.piece === "q"));
      } catch {
      }
      const before2 = b0.fen().split(" ");
      before2[1] = opp;
      before2[3] = "-";
      let couldBefore = [];
      try {
        couldBefore = new Chess(before2.join(" ")).moves({ verbose: true }).filter((m) => m.to === sq && (m.piece === "n" || m.piece === "b"));
      } catch {
      }
      if (movers.length && couldBefore.length && ["a", "b", "g", "h"].includes(mv.to[0])) {
        add(5, `emp\xEAche ${ART2[movers[0].piece]} adverse de venir en ${sq}`);
        break;
      }
    }
  }
  if (ply < 16 && !mv.captured) {
    const loose = piecesOf2(g, me2).filter((p) => p.type === "p" && g.attackers(p.square, opp).length && !g.attackers(p.square, me2).length);
    if (loose.some((p) => p.square === mv.to)) add(6, "offre un pion (gambit) pour gagner du temps ou ouvrir des lignes");
  }
  if (mv.piece === "p" && !mv.captured) {
    const dir = me2 === "w" ? 1 : -1;
    const [f, r] = fr(mv.to);
    const ctrl = [-1, 1].map((df) => f + df >= 0 && f + df <= 7 ? sqName(f + df, r + dir) : null).filter((sq) => sq && ["d4", "e4", "d5", "e5"].includes(sq));
    const c0 = ctrl.find((sq) => !(g.get(sq) && g.get(sq).color === opp));
    const mine = ctrl.find((sq) => g.get(sq) && g.get(sq).color === me2 && g.get(sq).type === "p");
    if (mine) add(4, `soutient le pion ${mine}`);
    else if (c0 && !["d4", "e4", "d5", "e5"].includes(mv.to)) add(3, `surveille la case ${c0}, au centre`);
    const nxt = r + dir >= 0 && r + dir <= 7 ? sqName(f, r + dir) : null;
    if (nxt && !g.get(nxt)) {
      for (const df of [-1, 1]) {
        if (f + df < 0 || f + df > 7 || r + 2 * dir < 0 || r + 2 * dir > 7) continue;
        const t = g.get(sqName(f + df, r + 2 * dir));
        if (t && t.color === opp && t.type !== "p" && t.type !== "k") {
          add(5, `menace d'avancer en ${nxt} pour chasser ${ART2[t.type]} en ${sqName(f + df, r + 2 * dir)}`);
          break;
        }
      }
    }
  }
  if (mv.piece === "p" && !mv.captured && ["c3", "c6"].includes(mv.to)) {
    const target = me2 === "w" ? "d4" : "d5";
    if (!g.get(target)) add(4, `pr\xE9pare la pouss\xE9e ${target}`);
  }
  const pawnAt = (gg, f, r, c) => {
    if (f < 0 || f > 7 || r < 0 || r > 7) return false;
    const q = gg.get(sqName(f, r));
    return q && q.type === "p" && q.color === c;
  };
  const fwd = me2 === "w" ? 1 : -1;
  const relRank = (sq) => me2 === "w" ? +sq[1] : 9 - +sq[1];
  if (mv.piece === "p") {
    const [f, r] = fr(mv.to);
    let best = null;
    for (const side of [-1, 1]) {
      const chain2 = [mv.to];
      let k = 1;
      while (pawnAt(g, f - side * k, r - fwd * k, me2)) {
        chain2.unshift(sqName(f - side * k, r - fwd * k));
        k++;
      }
      k = 1;
      while (pawnAt(g, f + side * k, r + fwd * k, me2)) {
        chain2.push(sqName(f + side * k, r + fwd * k));
        k++;
      }
      if (chain2.length >= 3 && (!best || chain2.length > best.length)) best = chain2;
    }
    if (best) add(6, `forme une cha\xEEne de pions (${best.join("-")}) : chaque pion prot\xE8ge le suivant, et la base ${best[0]} est le seul point \xE0 d\xE9fendre`);
    else if (pawnAt(g, f - 1, r - fwd, me2) || pawnAt(g, f + 1, r - fwd, me2)) {
      if (relRank(mv.to) >= 4) add(3, `avance le pion en restant prot\xE9g\xE9 par un autre pion`);
    }
    let passed = true;
    for (let rr = r + fwd; rr >= 0 && rr <= 7; rr += fwd) for (const df of [-1, 0, 1]) if (pawnAt(g, f + df, rr, opp)) passed = false;
    let wasPassed = true;
    const [f0, r0] = fr(mv.from);
    for (let rr = r0 + fwd; rr >= 0 && rr <= 7; rr += fwd) for (const df of [-1, 0, 1]) if (pawnAt(b0, f0 + df, rr, opp)) wasPassed = false;
    if (passed && !wasPassed) add(8, `cr\xE9e un pion pass\xE9 en ${mv.to} : plus aucun pion adverse ne peut l'arr\xEAter`);
    else if (passed && relRank(mv.to) >= 5) add(7, `pousse le pion pass\xE9 vers la promotion`);
    if (!passed && !mv.captured && relRank(mv.to) === 5 && "cdef".includes(mv.to[0])) add(4, "gagne de l'espace et g\xEAne les pi\xE8ces adverses");
  }
  if ((mv.piece === "n" || mv.piece === "b") && relRank(mv.to) >= 4 && relRank(mv.to) <= 6) {
    const [f, r] = fr(mv.to);
    const protectedByPawn = pawnAt(g, f - 1, r - fwd, me2) || pawnAt(g, f + 1, r - fwd, me2);
    let chaseable = false;
    for (let rr = r + fwd; rr >= 0 && rr <= 7; rr += fwd) for (const df of [-1, 1]) if (pawnAt(g, f + df, rr, opp)) chaseable = true;
    if (protectedByPawn && !chaseable) add(7, `installe ${ART2[mv.piece]} sur un avant-poste en ${mv.to} : prot\xE9g\xE9 par un pion, aucun pion adverse ne peut le chasser`);
  }
  if (mv.piece === "r") {
    const file2 = mv.to[0];
    let mineOn = false, theirsOn = false;
    for (let rr = 1; rr <= 8; rr++) {
      const q = g.get(file2 + rr);
      if (q && q.type === "p") {
        if (q.color === me2) mineOn = true;
        else theirsOn = true;
      }
    }
    if (relRank(mv.to) === 7) add(7, "installe la tour sur la 7e rang\xE9e, o\xF9 elle attaque les pions adverses");
    else if (!mineOn && !theirsOn && mv.from[0] !== file2) add(6, `place la tour sur la colonne ouverte ${file2}`);
    else if (!mineOn && theirsOn && mv.from[0] !== file2) add(5, `place la tour sur la colonne semi-ouverte ${file2}, face \xE0 un pion adverse`);
  }
  const rooksSee = (gg) => {
    const rs = piecesOf2(gg, me2).filter((p) => p.type === "r" && p.square[1] === (me2 === "w" ? "1" : "8"));
    if (rs.length < 2) return false;
    const [a, c] = rs.map((p) => p.square.charCodeAt(0)).sort((x, y) => x - y);
    for (let x = a + 1; x < c; x++) if (gg.get(String.fromCharCode(x) + rs[0].square[1])) return false;
    return true;
  };
  if (!rooksSee(b0) && rooksSee(g) && !mv.san.startsWith("O-O")) add(4, "connecte les tours");
  const bishops = (gg, c) => piecesOf2(gg, c).filter((p) => p.type === "b").length;
  if (mv.captured === "b" && bishops(g, me2) >= 2 && bishops(g, opp) < 2 && bishops(b0, opp) >= 2) add(6, "prend la paire de fous \xE0 l'adversaire");
  const material2 = piecesOf2(g, "w").concat(piecesOf2(g, "b")).filter((p) => p.type !== "k" && p.type !== "p").reduce((t, p) => t + VALUE2[p.type], 0);
  if (mv.piece === "k" && material2 <= 14 && !mv.san.startsWith("O-O")) {
    const dist = (sq) => {
      const [x, y] = fr(sq);
      return Math.max(Math.abs(x - 3.5), Math.abs(y - 3.5));
    };
    if (dist(mv.to) < dist(mv.from)) add(6, "active le roi : en finale, c'est une pi\xE8ce forte qui doit aller au centre");
  }
  if (mv.piece !== "k" && mv.piece !== "p" && material2 > 14) {
    const ksq = piecesOf2(g, opp).find((p) => p.type === "k")?.square;
    if (ksq) {
      const [kf, kr] = fr(ksq);
      let near = 0;
      for (let df = -1; df <= 1; df++) for (let dr = -1; dr <= 1; dr++) {
        if (kf + df < 0 || kf + df > 7 || kr + dr < 0 || kr + dr > 7) continue;
        if (g.attackers(sqName(kf + df, kr + dr), me2).includes(mv.to)) near++;
      }
      if (near >= 2) add(5, "rapproche une pi\xE8ce du roi adverse pour l'attaquer");
    }
  }
  if (mv.piece === "q" && ply < 10 && !out.length) add(3, "sort la dame t\xF4t : elle est active, mais elle pourra servir de cible");
  if (mv.piece === "r" && !out.some((x) => /tour/.test(x.text))) add(3, "active la tour");
  out.sort((a, b) => b.prio - a.prio);
  const seen = /* @__PURE__ */ new Set();
  return out.filter((x) => seen.has(x.text) ? false : seen.add(x.text)).map((x) => x.text);
}
var join = (arr) => arr.length > 1 ? arr.slice(0, -1).join(", ") + " et " + arr.at(-1) : arr[0] || "";
function explainMove(fen, uci, history = []) {
  const g = new Chess();
  const sans = [];
  try {
    for (const u of [...history, uci]) sans.push(g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san);
  } catch {
  }
  const key = sans.join(" ");
  if (BOOK[key]) return BOOK[key];
  const f = facts(fen, uci, history.at(-1) || null);
  if (!f.length) {
    const side = SIDE[new Chess(fen).turn()];
    return `Un coup de th\xE9orie : il garde la position des ${side} solide et pr\xE9pare la suite du d\xE9veloppement.`;
  }
  return cap("ce coup " + join(f.slice(0, 2))) + ".";
}

// web/review.mjs
var $ = (id) => document.getElementById(id);
var mode = "sum";
var lastKey = null;
var showAll = false;
var explain = false;
var NOTABLE = ["brilliant", "great", "tricky", "inaccuracy", "mistake", "miss", "blunder"];
var MAIN_ROWS = ["best", "excellent", "good", "mistake", "miss", "blunder"];
var ALL_ROWS = ["brilliant", "great", "tricky", "book", "best", "excellent", "good", "inaccuracy", "mistake", "miss", "blunder"];
var ICON = {
  bulb: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2.5a6.8 6.8 0 0 0-4 12.3c.7.5 1 1.2 1 2V18h6v-1.2c0-.8.4-1.5 1-2A6.8 6.8 0 0 0 12 2.5zM9.2 19.5h5.6v1a1.5 1.5 0 0 1-1.5 1.5h-2.6a1.5 1.5 0 0 1-1.5-1.5z"/></svg>',
  best: '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="7" fill="none" stroke="currentColor" stroke-width="2.4"/><path fill="currentColor" d="M10.5 6.6l1.2 2.5 2.7.3-2 1.9.6 2.7-2.5-1.4-2.4 1.4.5-2.7-2-1.9 2.8-.3z"/><path stroke="currentColor" stroke-width="3" stroke-linecap="round" d="M15.8 15.8l5 5"/></svg>',
  spark: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2.5l2.2 6.3 6.3 2.2-6.3 2.2L12 19.5l-2.2-6.3L3.5 11l6.3-2.2zM19 15.5l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M10.3 2h3.4l.5 2.6c.6.2 1.2.5 1.7.9l2.5-.9 1.7 3-2 1.7c.1.6.1 1.3 0 1.9l2 1.7-1.7 3-2.5-.9c-.5.4-1.1.7-1.7.9l-.5 2.6h-3.4l-.5-2.6c-.6-.2-1.2-.5-1.7-.9l-2.5.9-1.7-3 2-1.7a6 6 0 0 1 0-1.9l-2-1.7 1.7-3 2.5.9c.5-.4 1.1-.7 1.7-.9zM12 8.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4z" transform="translate(0 1.5) scale(1 .9)"/></svg>'
};
var FIG = { K: "\u265A", Q: "\u265B", R: "\u265C", B: "\u265D", N: "\u265E" };
var figurine = (san) => san.replace(/^[KQRBN]/, (c) => `<span class="fig">${FIG[c]}</span>`);
var evalChip = (e) => {
  if (!e) return "\u2026";
  if (e.mate != null) return e.mate === 0 ? e.v > 0 ? "1-0" : "0-1" : (e.mate > 0 ? "+" : "-") + "M" + Math.abs(e.mate);
  const x = e.v / 100;
  return (x > 0 ? "+" : "") + x.toFixed(2);
};
function ensureDom() {
  if ($("rvSum")) return;
  const main = document.querySelector("main");
  const boardCol = document.querySelector(".board-col");
  main.insertAdjacentHTML("afterbegin", `
    <div id="rvTop" class="rv-top"><button class="tr-icon" id="rvBack" aria-label="Retour">\u2190</button><div class="rv-title">Bilan de la partie</div><button class="tr-icon rv-gear" id="rvGear" aria-label="R\xE9glages">${ICON.gear}</button></div>
    <div id="rvSum" class="rv-sum">
      <div class="tr-coach"><div class="tr-avatar">\u265E</div><div class="tr-bubble" id="rvSumMsg"></div></div>
      <div id="rvGraphBox" class="rv-graph"></div>
      <div id="rvTable" class="rv-table"></div>
      <div class="rv-sticky"><button class="btn3d" id="rvStart">D\xE9marrer le bilan</button></div>
    </div>
    <div id="rvCoach" class="tr-coach rv-coach"><div class="tr-avatar">\u265E</div><div class="tr-bubble" id="rvMsg"></div></div>`);
  main.insertBefore($("rvCoach"), boardCol);
  $("rvGraphBox").appendChild($("graph"));
  const tab = $("tab-analysis");
  tab.insertAdjacentHTML("beforeend", `
    <div id="rvStrip" class="rv-strip"><button class="rv-nav" id="rvPrev">\u2039</button><div class="rv-moves" id="rvMoves"></div><button class="rv-nav" id="rvNext">\u203A</button></div>
    <div id="rvBar" class="rv-bar">
      <button class="tr-act" id="rvExplain"><span class="ic">${ICON.bulb}</span><span>Expliquer</span></button>
      <button class="tr-act" id="rvBest"><span class="ic">${ICON.best}</span><span>Meilleur</span></button>
      <button class="tr-act" id="rvClaude"><span class="ic">${ICON.spark}</span><span>Claude</span></button>
      <button class="btn3d" id="rvGo">Suivant</button>
    </div>`);
  $("rvBack").onclick = () => {
    if (mode === "step") {
      mode = "sum";
      render(true);
    } else document.querySelector('.tab[data-tab="games"]')?.click();
  };
  $("rvStart").onclick = () => {
    mode = "step";
    explain = false;
    const A2 = globalThis.__app;
    A2.S.variation = null;
    A2.setCursor({ line: "main", i: 1 });
    render(true);
    window.scrollTo(0, 0);
  };
  $("rvPrev").onclick = () => step(-1);
  $("rvNext").onclick = () => step(1);
  $("rvGo").onclick = () => {
    const A2 = globalThis.__app;
    const S = A2.S;
    if (S.cur.line === "var") {
      $("exitVar")?.click();
      return;
    }
    if (S.cur.i >= A2.lastPly()) {
      mode = "sum";
      render(true);
      window.scrollTo(0, 0);
      return;
    }
    explain = false;
    const next = S.grades.findIndex((g, i) => i >= S.cur.i && g && NOTABLE.includes(g.cls));
    A2.goMain(next >= 0 ? next + 1 : A2.lastPly());
  };
  $("rvGear").onclick = () => document.querySelector('.tab[data-tab="settings"]')?.click();
  $("rvExplain").onclick = () => {
    explain = !explain;
    render();
  };
  $("rvBest").onclick = () => document.body.classList.toggle("rv-best");
  $("rvClaude").onclick = () => globalThis.__app.askClaude();
}
function step(d) {
  const A2 = globalThis.__app;
  explain = false;
  const S = A2.S;
  if (S.cur.line === "var" && S.variation) {
    if (d < 0) A2.setCursor(S.cur.i > 1 ? { line: "var", i: S.cur.i - 1 } : { line: "main", i: S.variation.from });
    else if (S.cur.i < S.variation.nodes.length) A2.setCursor({ line: "var", i: S.cur.i + 1 });
    return;
  }
  if (d > 0 && S.variation && S.cur.i === S.variation.from) return A2.setCursor({ line: "var", i: 1 });
  A2.goMain(S.cur.i + d);
}
var me = (A2) => {
  const h = A2.S.game?.headers || {};
  const u = (A2.S.gameUser || A2.S.user || "").toLowerCase();
  return (h.Black || "").toLowerCase() === u ? "b" : "w";
};
function storyline(A2) {
  const S = A2.S;
  const c = me(A2);
  const res = S.game.headers.Result || "";
  const won = res === "1-0" && c === "w" || res === "0-1" && c === "b";
  const lost = res === "1-0" && c === "b" || res === "0-1" && c === "w";
  const wps = S.positions.map((p) => {
    const e = p?.eval;
    if (!e) return null;
    const w = e.mate != null ? e.v > 0 || e.mate > 0 ? 100 : 0 : A2.wp(e.v);
    return c === "w" ? w : 100 - w;
  }).filter((x) => x != null);
  const late = wps.slice(12);
  const min = late.length ? Math.min(...late) : 50, max = late.length ? Math.max(...late) : 50;
  if (won && min > 58) return "Tu as pris l'avantage et tu l'as gard\xE9 jusqu'au bout !";
  if (won && min < 30) return "Belle remont\xE9e ! Tu \xE9tais en difficult\xE9, mais tu as renvers\xE9 la partie.";
  if (won) return "Bien jou\xE9, tu as gagn\xE9 cette partie ! Regardons les moments cl\xE9s.";
  if (lost && max > 70) return "Tu avais l'avantage, mais il t'a \xE9chapp\xE9. Voyons o\xF9 \xE7a a tourn\xE9.";
  if (lost) return "Ton adversaire a pris le dessus. Regardons o\xF9 la partie s'est jou\xE9e.";
  return "Partie nulle : regardons les moments importants.";
}
function renderSummary(A2) {
  const S = A2.S;
  const h = S.game.headers;
  const sum = S.result?.summary;
  const pct = S.total ? Math.round(S.positions.filter(Boolean).length / S.total * 100) : 0;
  $("rvSumMsg").innerHTML = S.analysing ? `<div>J'analyse ta partie\u2026 <b>${pct} %</b></div><div class="tr-bar rv-pbar"><div style="width:${pct}%"></div></div>` : `<div>${A2.esc(storyline(A2))}</div>`;
  const counts = { w: {}, b: {} };
  S.grades.forEach((g, i) => {
    if (g) {
      const c = S.game.moves[i].color;
      counts[c][g.cls] = (counts[c][g.cls] || 0) + 1;
    }
  });
  const u = me(A2);
  const name = (c) => A2.esc(c === "w" ? h.White : h.Black);
  const rows = (showAll ? ALL_ROWS : MAIN_ROWS).map((k) => {
    const K = A2.CLS[k];
    const n = (c) => counts[c][k] || 0;
    return `<div class="rv-row"><div class="rv-lbl">${K.short || K.label}</div><div class="rv-n${n("w") ? "" : " z"}" style="color:${K.color}" data-c="w" data-k="${k}">${n("w")}</div><div class="rv-ic">${K.svg}</div><div class="rv-n${n("b") ? "" : " z"}" style="color:${K.color}" data-c="b" data-k="${k}">${n("b")}</div></div>`;
  }).join("");
  const acc = (c) => sum?.accuracy[c] != null ? String(sum.accuracy[c]).replace(".", ",") : "\u2026";
  const elo = (c) => sum?.elo[c] ? sum.elo[c] : "\u2026";
  $("rvTable").innerHTML = `
    <div class="rv-row rv-names"><div class="rv-lbl"></div><div class="rv-p">${name("w")}</div><div></div><div class="rv-p">${name("b")}</div></div>
    <div class="rv-row"><div class="rv-lbl">Joueurs</div><div class="rv-av w${u === "w" ? " me" : ""}">\u2659</div><div></div><div class="rv-av b${u === "b" ? " me" : ""}">\u265F</div></div>
    <div class="rv-row"><div class="rv-lbl">Pr\xE9cision</div><div class="rv-box w">${acc("w")}</div><div></div><div class="rv-box b">${acc("b")}</div></div>
    <div class="rv-sep"></div>
    ${rows}
    <button class="rv-more" id="rvMore" aria-label="Tout afficher">${showAll ? "\uFE3F" : "\uFE40"}</button>
    <div class="rv-sep"></div>
    <div class="rv-row"><div class="rv-lbl">Elo estim\xE9</div><div class="rv-box w">${elo("w")}</div><div></div><div class="rv-box b">${elo("b")}</div></div>`;
  $("rvMore").onclick = () => {
    showAll = !showAll;
    render();
  };
  $("rvTable").querySelectorAll(".rv-n:not(.z)").forEach((el) => el.onclick = () => {
    const idx = S.grades.map((g, i) => g && g.cls === el.dataset.k && S.game.moves[i].color === el.dataset.c ? i : -1).filter((i) => i >= 0);
    if (!idx.length) return;
    mode = "step";
    S.variation = null;
    A2.setCursor({ line: "main", i: idx[0] + 1 }, { anim: false });
    render(true);
    window.scrollTo(0, 0);
  });
  $("rvStart").disabled = S.analysing && !S.grades.length;
  $("rvStart").textContent = "D\xE9marrer le bilan";
}
var SIDE2 = { w: "les Blancs", b: "les Noirs" };
var cap2 = (t) => t.charAt(0).toUpperCase() + t.slice(1);
var pickFrom = (arr, seed) => arr[Math.abs(seed) % arr.length];
function clause(notes) {
  const out = [];
  for (const n of notes) {
    if (/peut être pris|sans défense/.test(n)) continue;
    if (n === "\xE9chec") out.push("donne \xE9chec");
    else if (n === "\xE9chec et mat") out.push("fait \xE9chec et mat");
    else if (n === "petit roque" || n === "grand roque") out.push("met le roi \xE0 l\u2019abri");
    else if (n.startsWith("fourchette")) out.push("fait une " + n);
    else if (n.startsWith("promotion en")) out.push("se transforme en " + n.slice(13));
    else out.push(n);
  }
  return out.length > 1 ? out.slice(0, -1).join(", ") + " et " + out.at(-1) : out[0] || "";
}
function idea(fen, uci, ply) {
  let mv;
  try {
    mv = new Chess(fen).move(uciMove(uci));
  } catch {
    return "";
  }
  const fromRank = +mv.from[1], toFile = mv.to[0], toRank = +mv.to[1];
  const home2 = mv.color === "w" ? 1 : 8;
  const center = "cdef".includes(toFile) && toRank >= 3 && toRank <= 6;
  if (mv.san.startsWith("O-O")) return "Le roi est maintenant \xE0 l\u2019abri et la tour entre dans le jeu.";
  if ((mv.piece === "n" || mv.piece === "b") && fromRank === home2) return center ? `D\xE9veloppe ${mv.piece === "n" ? "le cavalier" : "le fou"} vers le centre, l\xE0 o\xF9 il contr\xF4le le plus de cases.` : `Sort ${mv.piece === "n" ? "le cavalier" : "le fou"} et pr\xE9pare le roque.`;
  if (mv.piece === "p" && "de".includes(toFile) && ply < 20) return "Prend de la place au centre et lib\xE8re les pi\xE8ces.";
  if (mv.piece === "p" && ply < 20) return pickFrom(["Gagne de l\u2019espace sur l\u2019aile.", "Pr\xE9pare l\u2019arriv\xE9e des pi\xE8ces.", "Contr\xF4le des cases importantes."], ply);
  if (mv.piece === "r") return "Active la tour sur une meilleure colonne.";
  if (mv.piece === "k" && ply > 50) return "En finale, le roi devient une pi\xE8ce active.";
  if (mv.piece === "k") return "Met le roi en s\xE9curit\xE9.";
  if (mv.piece === "q") return "Place la dame sur une meilleure case.";
  if (mv.piece === "p") return "Avance le pion pour gagner de l\u2019espace.";
  return "Am\xE9liore la position de la pi\xE8ce.";
}
function coachText(A2, node2) {
  const S = A2.S, g = node2.grade, fen = node2.parentFen, uci = node2.move.uci, ply = S.cur.i;
  const pp = node2.parentPos || {};
  const side = node2.move.color, opp = side === "w" ? "b" : "w";
  const prevMv = S.game.moves[ply - 2];
  const prevTo = prevMv && /x/.test(prevMv.san) ? prevMv.uci?.slice(2, 4) : null;
  const me2 = describe(fen, uci, { forPlayedMove: true, prevTo });
  const bestUci = pp.lines?.[0]?.uci || pp.lines?.[0]?.pv?.[0];
  const best = bestUci && bestUci !== uci ? describe(fen, bestUci, { prevTo }) : null;
  const bestLine = pp.lines?.[0];
  const what = clause(me2.notes);
  const prevUci = S.game.moves[ply - 2]?.uci || null;
  const join22 = (a) => a.length > 1 ? a.slice(0, -1).join(", ") + " et " + a.at(-1) : a[0] || "";
  const fx = facts(fen, uci, prevUci);
  const bestFx = bestUci && bestUci !== uci ? facts(fen, bestUci, prevUci) : [];
  const plan = (() => {
    const pv = node2.pos?.lines?.[0]?.pv;
    if (!pv || pv.length < 2) return "";
    const gg = new Chess(node2.fen);
    try {
      gg.move(uciMove(pv[0]));
    } catch {
      return "";
    }
    const nf = facts(gg.fen(), pv[1], pv[0]);
    let san = "";
    try {
      san = describe(gg.fen(), pv[1]).fr;
    } catch {
      return "";
    }
    return nf.length && !/^(développe|active la tour)/.test(nf[0]) ? ` L'id\xE9e suivante : ${san}, qui ${nf[0]}.` : "";
  })();
  if (["inaccuracy", "mistake", "miss", "blunder"].includes(g.cls)) {
    const parts = [];
    const played = pp.played;
    const after = new Chess(fen);
    try {
      after.move(uciMove(uci));
    } catch {
    }
    const loose = me2.notes.find((n) => /peut être pris|sans défense/.test(n));
    if (played?.mate != null && (side === "w" ? played.mate < 0 : played.mate > 0)) parts.push(`Apr\xE8s ${me2.fr}, ${SIDE2[opp]} ont un mat en ${Math.abs(played.mate)} !`);
    else if (loose) parts.push(cap2(loose.startsWith("laisse") ? `${me2.fr} ${loose}.` : `apr\xE8s ${me2.fr}, ${loose}.`));
    const reply = played?.pv?.[1];
    if (reply && !parts.length) {
      const r = describe(after.fen(), reply, { prevTo: /x/.test(me2.san) ? uci.slice(2, 4) : null });
      const rc = clause(r.notes);
      if (rc) parts.push(`${cap2(SIDE2[opp])} r\xE9pondent ${r.fr}, qui ${rc}.`);
    }
    if (g.cls === "miss") parts.push("L\u2019adversaire venait de faire une faute, et ce coup ne la punit pas.");
    if (!parts.length) parts.push(pickFrom([`${me2.fr} laisse filer ${Math.round(g.loss)} % de chances de gain.`, `Avec ${me2.fr}, la position se d\xE9grade (${Math.round(g.loss)} % de chances de gain en moins).`, `${me2.fr} n\u2019est pas le bon plan ici.`], ply));
    if (best) {
      const bc = join22(bestFx.slice(0, 2)) || clause(best.notes);
      let bi = bc ? "" : idea(fen, bestUci, ply);
      const reply2 = pp.played?.pv?.[1];
      if (!bc && reply2 && reply2.slice(2, 4) === bestUci.slice(0, 2)) {
        const pc = new Chess(fen).get(bestUci.slice(0, 2));
        const ART3 = { p: "le pion", n: "le cavalier", b: "le fou", r: "la tour", q: "la dame", k: "le roi" };
        if (pc) bi = `Met ${ART3[pc.type]} \xE0 l\u2019abri.`;
      }
      let t = bc ? `Il fallait jouer ${best.fr}, qui ${bc}.` : `Il fallait jouer ${best.fr} : ${bi.charAt(0).toLowerCase() + bi.slice(1)}`;
      if (bestLine?.mate != null && (side === "w" ? bestLine.mate > 0 : bestLine.mate < 0)) t = `Il fallait jouer ${best.fr} : mat en ${Math.abs(bestLine.mate)} !`;
      parts.push(t);
    }
    return parts.join(" ");
  }
  if (g.cls === "book") {
    const hist = S.game.moves.slice(0, ply - 1).map((m) => m.uci);
    const bk = explainMove(fen, uci, hist);
    if (!/^(Ce coup|Un coup de théorie)/.test(bk)) return bk;
    const name = S.opening?.name;
    return pickFrom([name ? `On est dans la th\xE9orie de \xAB ${name} \xBB.` : "Un coup connu de la th\xE9orie.", "Coup de th\xE9orie : les joueurs forts jouent souvent ce coup ici.", what ? cap2(what) + ", comme le veut la th\xE9orie." : idea(fen, uci, ply)], ply);
  }
  const base = fx.length ? `${me2.fr} ${join22(fx.slice(0, 2))}.` : what ? `${me2.fr} ${what}.` : idea(fen, uci, ply);
  if (g.cls === "brilliant") return `${base} Un sacrifice brillant : la pi\xE8ce peut \xEAtre prise, mais la position tient !`;
  if (g.cls === "great") return `${base} C\u2019\xE9tait le seul coup qui gardait l\u2019\xE9quilibre \u2014 bien trouv\xE9 !${plan}`;
  if (g.cls === "tricky") return `${base} Pas le meilleur coup, mais il tend un pi\xE8ge difficile \xE0 voir pour l\u2019adversaire${best ? " (le plus solide \xE9tait " + best.fr + ")" : ""}.`;
  if (g.cls === "forced") return "Seul coup l\xE9gal : il n\u2019y avait pas d\u2019autre choix.";
  if (g.cls === "best") return `${base}${plan || " " + pickFrom(["C\u2019est exactement le bon coup.", "Le moteur n\u2019aurait pas fait mieux.", "Le coup le plus pr\xE9cis.", "Parfait."], ply)}`;
  if (best) {
    const bc = bestFx[0] || clause(best.notes);
    return `${base} ${g.cls === "excellent" ? "Tr\xE8s bien, m\xEAme si" : "Correct, mais"} ${best.fr} \xE9tait ${g.cls === "excellent" ? "un peu plus pr\xE9cis" : "plus fort"}${bc && bc !== fx[0] && bc !== what ? " : il " + bc : ""}.`;
  }
  return base;
}
function altArrow(A2, node2) {
  const box = document.querySelector(".board-box");
  if (!box) return;
  let svg = document.getElementById("rvAlt");
  const bad = node2?.grade && ["inaccuracy", "mistake", "miss", "blunder"].includes(node2.grade.cls);
  const u = bad ? node2.parentPos?.lines?.[0]?.uci || node2.parentPos?.lines?.[0]?.pv?.[0] : null;
  if (!u || u === node2.move?.uci) {
    if (svg) svg.innerHTML = "";
    return;
  }
  if (!svg) {
    box.insertAdjacentHTML("beforeend", '<svg id="rvAlt" class="rv-alt" viewBox="0 0 8 8" preserveAspectRatio="none"></svg>');
    svg = document.getElementById("rvAlt");
  }
  const flip = A2.S.flipped;
  const xy = (sq) => {
    const f = sq.charCodeAt(0) - 97, r = +sq[1];
    return [(flip ? 7 - f : f) + 0.5, (flip ? r - 1 : 8 - r) + 0.5];
  };
  const [x1, y1] = xy(u.slice(0, 2)), [x2, y2] = xy(u.slice(2, 4));
  const k = 1 - 0.32 / Math.hypot(x2 - x1, y2 - y1);
  svg.innerHTML = `<defs><marker id="rvHead" markerWidth="4" markerHeight="4" refX="2.2" refY="2" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L4,2 L0,4 z" fill="rgba(129,182,76,.95)"/></marker></defs>
    <circle cx="${x1}" cy="${y1}" r=".44" fill="rgba(129,182,76,.35)"/>
    <line x1="${x1}" y1="${y1}" x2="${x1 + (x2 - x1) * k}" y2="${y1 + (y2 - y1) * k}" stroke="rgba(129,182,76,.95)" stroke-width=".2" stroke-linecap="round" marker-end="url(#rvHead)"/>`;
}
function bestChip(A2, node2) {
  const g = node2.grade;
  if (!["inaccuracy", "mistake", "miss", "blunder"].includes(g.cls)) return "";
  const u = node2.parentPos?.lines?.[0]?.uci || node2.parentPos?.lines?.[0]?.pv?.[0];
  if (!u || u === node2.move.uci) return "";
  let san = "";
  try {
    san = new Chess(node2.parentFen).move(uciMove(u)).san;
  } catch {
    return "";
  }
  return `<div class="rv-bestchip"><span class="bi">${A2.CLS.best.svg}</span>Meilleur coup : <b>${figurine(A2.esc(san))}</b><span class="rv-ev sm">${evalChip(node2.parentPos?.eval)}</span></div>`;
}
function renderStep(A2) {
  const S = A2.S;
  const node2 = A2.curNode();
  const msg2 = $("rvMsg");
  const where = S.cur.line + S.cur.i;
  if (where !== lastWhere) {
    lastWhere = where;
    document.body.classList.remove("rv-best");
  }
  document.body.style.setProperty("--gcol", node2?.grade ? A2.CLS[node2.grade.cls].color : "#f5f682");
  if (!node2?.move) {
    msg2.className = "tr-bubble";
    msg2.innerHTML = `<div class="tr-bubble-h">D\xE9but de la partie</div><div>${S.opening ? "Ouverture : " + A2.esc(S.opening.name) : "Appuie sur Suivant pour revoir la partie coup par coup."}</div>`;
  } else {
    const san = A2.esc(node2.move.fr || A2.sanFr(node2.move.san));
    const g = node2.grade;
    if (!g) {
      msg2.className = "tr-bubble";
      msg2.innerHTML = `<div class="tr-bubble-h">${san}</div><div>${node2.error ? A2.esc(node2.error) : "Analyse en cours\u2026"}</div>`;
    } else {
      const K = A2.CLS[g.cls];
      let body = coachText(A2, node2);
      const more = explain ? (g.comment?.lines || []).map((l) => `<div class="rv-more-l">${A2.esc(l)}</div>`).join("") : "";
      msg2.className = "tr-bubble rv-" + (["inaccuracy", "mistake", "miss", "blunder"].includes(g.cls) ? "bad" : "ok");
      msg2.innerHTML = `<div class="tr-bubble-h"><span class="bi">${K.svg}</span><span class="rv-h">${san} est ${A2.ARTICLE[g.cls] || K.label.toLowerCase()}</span><span class="rv-ev">${evalChip(node2.pos?.eval)}</span></div>
        ${body ? `<div>${A2.esc(body)}</div>` : ""}${bestChip(A2, node2)}${more}`;
    }
  }
  if (node2?.fen) {
    const w = node2.fen.split(" ")[1] === "w";
    msg2.insertAdjacentHTML("beforeend", `<div class="rv-turn"><span class="rv-dot ${w ? "w" : "b"}"></span>${S.cur.line === "var" ? "Ta variante \xB7 " : ""}Aux ${w ? "Blancs" : "Noirs"} de jouer</div>`);
  }
  altArrow(A2, node2);
  const box = $("rvMoves");
  const cur = S.cur.line === "main" ? S.cur.i : -1;
  const V = S.variation;
  const icon = (g) => g && g.cls !== "good" ? `<span class="gi-s">${A2.CLS[g.cls].svg}</span>` : "";
  const mains = V ? S.game.moves.slice(0, V.from) : S.game.moves;
  box.innerHTML = mains.map((m, i) => `${m.color === "w" ? `<span class="rv-num">${m.num}.</span>` : ""}<span class="rv-m${cur === i + 1 ? " cur" : ""}" data-i="${i + 1}">${icon(S.grades[i])}${figurine(A2.esc(m.san))}</span>`).join("") + (V ? '<span class="rv-vtag">Variante</span>' + V.nodes.map((n, k) => {
    const m = n.move;
    const num = m.color === "w" ? `<span class="rv-num">${m.num}.</span>` : k === 0 ? `<span class="rv-num">${m.num}\u2026</span>` : "";
    return `${num}<span class="rv-m rv-vm${S.cur.line === "var" && S.cur.i === k + 1 ? " cur" : ""}" data-k="${k + 1}">${icon(n.grade)}${figurine(A2.esc(m.san))}</span>`;
  }).join("") : "");
  box.querySelectorAll(".rv-m").forEach((el) => el.onclick = () => {
    explain = false;
    if (el.dataset.k) return A2.setCursor({ line: "var", i: +el.dataset.k });
    A2.S.variation = null;
    A2.setCursor({ line: "main", i: +el.dataset.i });
  });
  const c = box.querySelector(".rv-m.cur");
  if (c) box.scrollLeft = c.offsetLeft - box.clientWidth / 2 + c.offsetWidth / 2;
  else if (cur === 0) box.scrollLeft = 0;
  const end = S.cur.line === "main" && S.cur.i >= A2.lastPly();
  $("rvGo").textContent = S.cur.line === "var" ? "Revenir \xE0 la partie" : end ? "Voir le bilan" : "Suivant";
  $("rvExplain").classList.toggle("on", explain);
}
var pending = false;
var lastWhere = "";
var lastState = "off";
function render(redraw = false) {
  const A2 = globalThis.__app;
  if (!A2) return;
  ensureDom();
  const S = A2.S;
  if (S.key !== lastKey) {
    lastKey = S.key;
    mode = "sum";
    showAll = false;
  }
  const on = document.body.dataset.tab === "analysis" && !!S.game;
  document.body.classList.toggle("rv-on", on);
  document.body.classList.toggle("rvm-sum", on && mode === "sum");
  document.body.classList.toggle("rvm-step", on && mode === "step");
  const state = on ? mode : "off";
  if (state !== lastState) {
    lastState = state;
    redraw = true;
  }
  if (!on) return;
  if (mode === "sum") renderSummary(A2);
  else renderStep(A2);
  if (redraw && !pending) {
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      A2.renderAll({ board: true });
    });
  }
}
globalThis.addEventListener("app-render", () => render());
new MutationObserver(() => render(true)).observe(document.body, { attributes: true, attributeFilter: ["data-tab"] });

// web/shims/path.js
function normalize(p) {
  const abs = p.startsWith("/");
  const out = [];
  for (const s of p.split("/")) {
    if (!s || s === ".") continue;
    if (s === "..") out.pop();
    else out.push(s);
  }
  return (abs ? "/" : "") + out.join("/");
}
var join2 = (...a) => normalize(a.filter(Boolean).join("/"));
var resolve = (...a) => {
  let p = "";
  for (const x of a) p = x.startsWith("/") ? x : p + "/" + x;
  return normalize(p.startsWith("/") ? p : "/" + p);
};
var dirname = (p) => {
  const n = normalize(p);
  const i = n.lastIndexOf("/");
  return i <= 0 ? "/" : n.slice(0, i);
};
var basename = (p, ext) => {
  let b = p.split("/").pop();
  if (ext && b.endsWith(ext)) b = b.slice(0, -ext.length);
  return b;
};
var extname = (p) => {
  const b = basename(p);
  const i = b.lastIndexOf(".");
  return i > 0 ? b.slice(i) : "";
};
var sep = "/";
var path_default = { join: join2, resolve, dirname, basename, extname, sep };

// web/shims/fs.js
var A = globalThis.AndroidFS;
var toPath = (p) => (p instanceof URL ? decodeURIComponent(p.pathname) : String(p)).replace(/\\/g, "/");
var LS = "fs:";
var M = /* @__PURE__ */ new Map();
var db = null;
function idb() {
  return new Promise((resolve2) => {
    try {
      const r = indexedDB.open("analyse-echecs", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("files");
      r.onsuccess = () => resolve2(r.result);
      r.onerror = () => resolve2(null);
    } catch {
      resolve2(null);
    }
  });
}
function put(p, v) {
  if (!db) {
    try {
      if (v == null) localStorage.removeItem(LS + p);
      else localStorage.setItem(LS + p, v);
    } catch {
    }
    return;
  }
  const tx = db.transaction("files", "readwrite");
  if (v == null) tx.objectStore("files").delete(p);
  else tx.objectStore("files").put(v, p);
}
if (!A) {
  db = await idb();
  if (db) {
    await new Promise((resolve2) => {
      const tx = db.transaction("files", "readonly");
      const req = tx.objectStore("files").openCursor();
      req.onsuccess = () => {
        const c = req.result;
        if (c) {
          M.set(c.key, c.value);
          c.continue();
        } else resolve2();
      };
      req.onerror = () => resolve2();
    });
    for (const k of Object.keys(localStorage)) if (k.startsWith(LS)) {
      const p = k.slice(LS.length);
      if (!M.has(p)) {
        M.set(p, localStorage.getItem(k));
        put(p, M.get(p));
      }
      localStorage.removeItem(k);
    }
  } else {
    for (const k of Object.keys(localStorage)) if (k.startsWith(LS)) M.set(k.slice(LS.length), localStorage.getItem(k));
  }
}
var mset = (p, v) => {
  if (v == null) M.delete(p);
  else M.set(p, v);
  put(p, v);
};
function assetSync(p) {
  try {
    const x = new XMLHttpRequest();
    x.open("GET", p, false);
    x.send();
    return x.status === 200 ? x.responseText : null;
  } catch {
    return null;
  }
}
function rawRead(p) {
  if (A) {
    const r = A.read(p);
    return r == null ? null : r;
  }
  const v = M.get(p);
  return v != null ? v : assetSync(p);
}
var notFound = (p) => Object.assign(new Error(`ENOENT: ${p}`), { code: "ENOENT" });
function readFileSync(file2) {
  const p = toPath(file2);
  const r = rawRead(p);
  if (r == null) throw notFound(p);
  return r;
}
function writeFileSync(file2, data) {
  const p = toPath(file2);
  if (A) A.write(p, String(data));
  else mset(p, String(data));
}
function appendFileSync(file2, data) {
  const p = toPath(file2);
  if (A) A.append(p, String(data));
  else mset(p, (M.get(p) || "") + data);
}
function existsSync(file2) {
  const p = toPath(file2);
  if (A) return A.exists(p);
  return M.has(p) || [...M.keys()].some((k) => k.startsWith(p + "/"));
}
function mkdirSync(dir) {
  if (A) A.mkdir(toPath(dir));
}
function readdirSync(dir) {
  const p = toPath(dir).replace(/\/$/, "");
  if (A) return JSON.parse(A.list(p));
  const out = /* @__PURE__ */ new Set();
  for (const k of M.keys()) if (k.startsWith(p + "/")) out.add(k.slice(p.length + 1).split("/")[0]);
  return [...out];
}
function renameSync(a, b) {
  const pa = toPath(a), pb = toPath(b);
  if (A) A.rename(pa, pb);
  else {
    mset(pb, M.get(pa));
    mset(pa, null);
  }
}
function unlinkSync(file2) {
  const p = toPath(file2);
  if (A) A.remove(p);
  else mset(p, null);
}
function statSync(file2) {
  const p = toPath(file2);
  const n = A ? A.size(p) : M.has(p) ? M.get(p).length : -1;
  if (n < 0) throw notFound(p);
  return { size: n, isFile: () => true, isDirectory: () => false };
}
var fs_default = { readFileSync, writeFileSync, appendFileSync, existsSync, mkdirSync, readdirSync, renameSync, unlinkSync, statSync };

// web/shims/misc.js
var fileURLToPath = (u) => decodeURIComponent((u instanceof URL ? u : new URL(u)).pathname);

// ../native/util.mjs
var NATIVE_DIR = path_default.dirname(fileURLToPath(import.meta.url));
var ROOT_DIR = path_default.dirname(NATIVE_DIR);
var DATA_DIR = path_default.join(NATIVE_DIR, "data");
fs_default.mkdirSync(DATA_DIR, { recursive: true });
var LOG_FILE = path_default.join(DATA_DIR, "host.log");
function log(...args) {
  const line = `[${(/* @__PURE__ */ new Date()).toISOString()}] ${args.map((a) => a instanceof Error ? a.stack : typeof a === "string" ? a : JSON.stringify(a)).join(" ")}
`;
  try {
    if (fs_default.existsSync(LOG_FILE) && fs_default.statSync(LOG_FILE).size > 2e6) fs_default.renameSync(LOG_FILE, LOG_FILE + ".old");
    fs_default.appendFileSync(LOG_FILE, line);
  } catch {
  }
}
var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
var UA = "local-chess-analysis/2.0";
async function fetchJSON(url, { retries = 4, timeout = 2e4 } = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      const browser = typeof window !== "undefined";
      const signal = typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(timeout) : void 0;
      const r = await fetch(url, browser ? { signal } : { headers: { "User-Agent": UA, Accept: "application/json" }, signal });
      if (r.status === 404) return null;
      if (r.status === 429) {
        const err = new Error("429");
        err.status = 429;
        throw err;
      }
      if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status} sur ${url}`), { status: r.status });
      return await r.json();
    } catch (e) {
      if (attempt >= retries || e.status && e.status !== 429 && e.status < 500) throw e;
      await sleep(e.status === 429 ? 2e3 * (attempt + 1) : 800 * (attempt + 1));
    }
  }
}
function readJSON(file2, fallback = null) {
  try {
    return JSON.parse(fs_default.readFileSync(file2, "utf8"));
  } catch {
    return fallback;
  }
}
function writeJSON(file2, data) {
  fs_default.mkdirSync(path_default.dirname(file2), { recursive: true });
  const tmp = file2 + ".tmp";
  fs_default.writeFileSync(tmp, JSON.stringify(data));
  fs_default.renameSync(tmp, file2);
}

// web/engine-web.mjs
var SITE = true;
var MT = !SITE && typeof SharedArrayBuffer !== "undefined" && !!globalThis.crossOriginIsolated && !location.search.includes("mono") && localStorage.getItem("sf-mono") !== "1";
var BASE = SITE ? "https://unpkg.com/stockfish@19.0.1/bin/" : new URL("../stockfish/", import.meta.url).href;
var CACHE = "stockfish-19.0.1";
var FILES = ["stockfish-19-lite-single.js", "stockfish-19-lite-single.wasm"];
async function engineInstalled() {
  if (!SITE) return true;
  try {
    const c = await caches.open(CACHE);
    return (await Promise.all(FILES.map((f) => c.match(BASE + f)))).every(Boolean);
  } catch {
    return false;
  }
}
async function removeEngine() {
  try {
    await caches.delete(CACHE);
  } catch {
  }
  singleUrl = null;
}
async function download(onProgress) {
  const c = await caches.open(CACHE);
  const bufs = [];
  let got = 0;
  const total = 1845971 + 28230;
  for (const f of FILES) {
    const r = await fetch(BASE + f);
    if (!r.ok) throw new Error("T\xE9l\xE9chargement impossible (" + r.status + ").");
    const reader = r.body.getReader();
    const parts = [];
    for (; ; ) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      got += value.length;
      onProgress(Math.min(1, got / total));
    }
    const blob = new Blob(parts);
    bufs.push(blob);
    await c.put(BASE + f, new Response(blob, { headers: { "Content-Type": f.endsWith(".wasm") ? "application/wasm" : "text/javascript" } }));
  }
}
var asking = null;
function ensureEngine() {
  if (!SITE) return Promise.resolve();
  if (!asking) asking = (async () => {
    if (await engineInstalled()) return;
    await new Promise((resolve2, reject) => {
      const box = document.createElement("div");
      box.className = "sf-modal";
      box.innerHTML = `<div class="sf-card"><div class="sf-ico">\u265E</div><h3>Installer le moteur d'analyse</h3>
        <p>Pour analyser tes parties, le site a besoin de <b>Stockfish</b>, le moteur d'\xE9checs gratuit le plus fort.
        Il se t\xE9l\xE9charge une seule fois (<b>1,9 Mo</b>) puis reste dans ton navigateur : l'analyse tourne ensuite sur ton appareil.</p>
        <div class="sf-bar hidden"><i></i></div><div class="sf-msg muted small"></div>
        <div class="sf-btns"><button class="btn" data-a="no">Plus tard</button><button class="btn3d" data-a="yes">T\xE9l\xE9charger (1,9 Mo)</button></div>
        <div class="muted small sf-lic">Stockfish est un logiciel libre (licence GPL v3), t\xE9l\xE9charg\xE9 depuis unpkg.com.</div></div>`;
      document.body.appendChild(box);
      const close = () => box.remove();
      box.querySelector("[data-a=no]").onclick = () => {
        close();
        reject(Object.assign(new Error("Le moteur Stockfish n\u2019est pas install\xE9."), { cancelled: true }));
      };
      box.querySelector("[data-a=yes]").onclick = async (ev) => {
        ev.target.disabled = true;
        box.querySelector(".sf-bar").classList.remove("hidden");
        const bar = box.querySelector(".sf-bar i"), msg2 = box.querySelector(".sf-msg");
        try {
          await download((x) => {
            bar.style.width = Math.round(x * 100) + "%";
            msg2.textContent = `T\xE9l\xE9chargement\u2026 ${Math.round(x * 100)} %`;
          });
          msg2.textContent = "Moteur install\xE9 !";
          setTimeout(() => {
            close();
            resolve2();
          }, 500);
        } catch (e) {
          msg2.textContent = (e.message || "Erreur") + " V\xE9rifie ta connexion et r\xE9essaie.";
          ev.target.disabled = false;
        }
      };
    });
  })().finally(() => {
    asking = null;
  });
  return asking;
}
async function getFile(f) {
  if (SITE) {
    const c = await caches.open(CACHE);
    const r = await c.match(BASE + f);
    if (r) return r;
  }
  return fetch(BASE + f);
}
var singleUrl = null;
async function singleWorkerUrl() {
  if (!singleUrl) singleUrl = (async () => {
    const [js, wasm] = await Promise.all([
      getFile("stockfish-19-lite-single.js").then((r) => r.blob()),
      getFile("stockfish-19-lite-single.wasm").then((r) => r.arrayBuffer())
    ]);
    const jsUrl = URL.createObjectURL(new Blob([js], { type: "text/javascript" }));
    const wasmUrl = URL.createObjectURL(new Blob([wasm], { type: "application/wasm" }));
    return jsUrl + "#" + encodeURIComponent(wasmUrl);
  })();
  return singleUrl;
}
var Engine = class {
  constructor() {
    this.queue = [];
    this.busy = false;
    this.listeners = /* @__PURE__ */ new Set();
    this.name = "Stockfish 19 Lite";
    this.threads = 1;
  }
  async start() {
    this.worker = new Worker(this.mt ? BASE + "stockfish-19-lite.js" : await singleWorkerUrl());
    this.worker.onmessage = (e) => {
      const text = typeof e.data === "string" ? e.data : String(e.data?.data ?? "");
      for (const line of text.split("\n")) {
        const l = line.trim();
        if (l) for (const f of [...this.listeners]) f(l);
      }
    };
    this.worker.onerror = () => {
      this.dead = true;
      for (const f of [...this.listeners]) f("__exit__");
    };
    const idLine = this.waitFor((l) => l.startsWith("id name"), this.mt ? 2e4 : 6e4);
    const ok = this.waitFor((l) => l === "uciok", this.mt ? 2e4 : 6e4);
    this.send("uci");
    this.name = (await idLine).slice(8).replace(/ WASM.*$/, "");
    await ok;
    if (this.mt) this.send(`setoption name Threads value ${this.threads}`);
    this.send("setoption name Hash value 32");
    this.multipv = 0;
    await this.ready();
  }
  send(cmd) {
    if (!this.dead) this.worker.postMessage(cmd);
  }
  waitFor(pred, timeout = 0) {
    return new Promise((resolve2, reject) => {
      let timer;
      const f = (line) => {
        if (line === "__exit__") {
          this.listeners.delete(f);
          clearTimeout(timer);
          reject(new Error("Stockfish s\u2019est arr\xEAt\xE9."));
        } else if (pred(line)) {
          this.listeners.delete(f);
          clearTimeout(timer);
          resolve2(line);
        }
      };
      this.listeners.add(f);
      if (timeout) timer = setTimeout(() => {
        this.listeners.delete(f);
        reject(new Error("Stockfish ne r\xE9pond pas."));
      }, timeout);
    });
  }
  async ready() {
    const p = this.waitFor((l) => l === "readyok", 6e4);
    this.send("isready");
    await p;
  }
  async run(fen, { depth = 22, multipv = 2, searchmoves = null, maxTime = 25e3 }) {
    if (this.dead) throw new Error("Stockfish s\u2019est arr\xEAt\xE9.");
    if (this.multipv !== multipv) {
      this.send(`setoption name MultiPV value ${multipv}`);
      this.multipv = multipv;
      await this.ready();
    }
    const lines2 = [];
    const onLine = (line) => {
      if (!line.startsWith("info ") || !line.includes(" pv ")) return;
      const t = line.split(" ");
      if (t.includes("lowerbound") || t.includes("upperbound")) return;
      const k = t.indexOf("multipv");
      const idx = k >= 0 ? +t[k + 1] - 1 : 0;
      const s = t.indexOf("score");
      const info = { depth: +t[t.indexOf("depth") + 1], pv: t.slice(t.indexOf("pv") + 1) };
      if (t[s + 1] === "cp") info.cp = +t[s + 2];
      else info.mate = +t[s + 2];
      lines2[idx] = info;
    };
    this.listeners.add(onLine);
    const done = this.waitFor((l) => l.startsWith("bestmove"));
    this.send("position fen " + fen);
    this.send(`go depth ${depth} movetime ${maxTime}` + (searchmoves && searchmoves.length ? " searchmoves " + searchmoves.join(" ") : ""));
    try {
      const bm = await done;
      return { lines: lines2.filter(Boolean), bestmove: bm.split(" ")[1] };
    } finally {
      this.listeners.delete(onLine);
    }
  }
  quit() {
    try {
      this.send("quit");
      this.worker.terminate();
    } catch {
    }
    this.dead = true;
  }
};
var EnginePool = class {
  constructor() {
    const cores = navigator.hardwareConcurrency || 4;
    if (MT) {
      this.size = Math.max(1, Math.floor(cores / 3));
      this.threadsEach = Math.max(1, Math.floor(cores / this.size));
    } else {
      this.size = Math.max(1, Math.min(4, cores - 1));
      this.threadsEach = 1;
    }
    this.threads = this.size * this.threadsEach;
    this.engines = [];
    this.queue = [];
    this.name = "Stockfish 19 Lite";
  }
  async start() {
    await ensureEngine();
    const launch = async () => {
      this.engines = [];
      for (let i = 0; i < this.size; i++) {
        const e = new Engine();
        e.mt = MT;
        e.threads = this.threadsEach;
        this.engines.push(e);
      }
      await Promise.all(this.engines.map((e) => e.start()));
    };
    try {
      await launch();
    } catch (err) {
      if (!MT) throw err;
      for (const e of this.engines) e.quit();
      MT = false;
      try {
        localStorage.setItem("sf-mono", "1");
      } catch {
      }
      const cores = navigator.hardwareConcurrency || 4;
      this.size = Math.max(1, Math.min(4, cores - 1));
      this.threadsEach = 1;
      this.threads = this.size;
      await launch();
    }
    this.name = this.engines[0].name;
  }
  search(fen, o) {
    return new Promise((resolve2, reject) => {
      const job = { fen, o, resolve: resolve2, reject };
      if (o.priority) this.queue.unshift(job);
      else this.queue.push(job);
      this.pump();
    });
  }
  pump() {
    for (const e of this.engines) {
      if (e.busy || e.dead || !this.queue.length) continue;
      const job = this.queue.shift();
      e.busy = true;
      e.run(job.fen, job.o).then(job.resolve, job.reject).finally(() => {
        e.busy = false;
        this.pump();
      });
    }
    if (this.queue.length && this.engines.every((e) => e.dead)) {
      for (const j of this.queue.splice(0)) j.reject(new Error("Stockfish s\u2019est arr\xEAt\xE9."));
    }
  }
  clearQueue(reason = "annul\xE9") {
    const keep = [];
    for (const j of this.queue) {
      if (j.o.priority) keep.push(j);
      else j.reject(Object.assign(new Error(reason), { cancelled: true }));
    }
    this.queue = keep;
  }
  quit() {
    for (const e of this.engines) e.quit();
  }
};

// ../native/chesscom.mjs
var GAMES_DIR = path_default.join(DATA_DIR, "games");
var cacheFile = (user) => path_default.join(GAMES_DIR, user.toLowerCase().replace(/[^a-z0-9_-]/g, "_") + ".json");
var DRAWS = ["agreed", "repetition", "stalemate", "insufficient", "50move", "timevsinsufficient"];
var gameIdOf = (url) => (url || "").split("/").pop();
function isFinished(g) {
  return !!(g.end_time && g.pgn && g.white?.result && g.black?.result && !/\[Result "\*"\]/.test(g.pgn));
}
function summarize(g, user) {
  const me2 = user.toLowerCase();
  const white = g.white.username.toLowerCase() === me2;
  const mine = white ? g.white : g.black;
  const opp = white ? g.black : g.white;
  const res = mine.result === "win" ? "win" : DRAWS.includes(mine.result) ? "draw" : "loss";
  const eco = (g.eco || "").split("/").pop().replace(/-/g, " ");
  return {
    id: gameIdOf(g.url),
    url: g.url,
    end: g.end_time,
    tc: g.time_class,
    rated: !!g.rated,
    color: white ? "w" : "b",
    res,
    reason: mine.result === "win" ? opp.result : mine.result,
    me: { name: mine.username, rating: mine.rating },
    opp: { name: opp.username, rating: opp.rating },
    eco
  };
}
async function getAllGames(user, onProgress, { refresh = false } = {}) {
  user = user.trim();
  const file2 = cacheFile(user);
  const cache2 = readJSON(file2, { user, months: {} });
  let list;
  try {
    list = await fetchJSON(`https://api.chess.com/pub/player/${encodeURIComponent(user.toLowerCase())}/games/archives`);
  } catch (e) {
    if (!e.status && typeof window !== "undefined") throw new Error("Impossible de joindre chess.com depuis ce navigateur (" + e.message + "). Si tu utilises le relais priv\xE9 iCloud, un VPN ou un bloqueur de publicit\xE9, d\xE9sactive-le pour ce site puis r\xE9essaie.");
    throw e;
  }
  if (!list) throw new Error(`Joueur \xAB ${user} \xBB introuvable sur chess.com.`);
  const archives = list.archives || [];
  const recent = new Set(archives.slice(-2));
  const todo2 = archives.filter((u) => refresh || recent.has(u) || !cache2.months[u]);
  let done = archives.length - todo2.length;
  onProgress?.({ done, total: archives.length });
  let next = 0;
  const worker = async () => {
    while (next < todo2.length) {
      const u = todo2[next++];
      try {
        const d = await fetchJSON(u);
        cache2.months[u] = (d?.games || []).filter((g) => g.rules === "chess" && isFinished(g)).map((g) => ({ s: summarize(g, user), pgn: g.pgn }));
      } catch (e) {
        log("archive", u, e.message);
      }
      done++;
      onProgress?.({ done, total: archives.length });
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  cache2.updated = Date.now();
  writeJSON(file2, cache2);
  return allFromCache(cache2);
}
function allFromCache(cache2) {
  const out = [];
  for (const m of Object.values(cache2.months)) for (const g of m) out.push(g);
  out.sort((a, b) => b.s.end - a.s.end);
  return out;
}
function getGame(user, id) {
  const cache2 = readJSON(cacheFile(user));
  if (!cache2) return null;
  for (const m of Object.values(cache2.months)) {
    const g = m.find((x) => x.s.id === String(id));
    if (g) return g;
  }
  return null;
}
async function findGameByUrl(url, fallbackUser) {
  const m = url.match(/\/game\/(?:(live|daily)\/)?(\d+)/);
  if (!m) throw new Error("Lien de partie chess.com non reconnu.");
  const type = m[1] || "live";
  const id = m[2];
  let players = [];
  const months = [];
  try {
    const cb = await fetchJSON(`https://www.chess.com/callback/${type}/game/${id}`, { retries: 1 });
    const g = cb?.game || {};
    if (g.isFinished === false) throw Object.assign(new Error("Cette partie est encore en cours : elle ne peut pas \xEAtre analys\xE9e."), { inProgress: true });
    const h = g.pgnHeaders || {};
    players = [h.White, h.Black].filter(Boolean);
    const end = g.endTime ? new Date(g.endTime * 1e3) : h.Date ? new Date(h.Date.replace(/\./g, "-")) : null;
    if (end && !isNaN(end)) {
      months.push([end.getUTCFullYear(), end.getUTCMonth() + 1]);
      const prev = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - 1, 1));
      months.push([prev.getUTCFullYear(), prev.getUTCMonth() + 1]);
    }
  } catch (e) {
    if (e.inProgress) throw e;
  }
  if (fallbackUser) players = [fallbackUser, ...players.filter((p) => p.toLowerCase() !== fallbackUser.toLowerCase())];
  if (!months.length) {
    const d = /* @__PURE__ */ new Date();
    for (let k = 0; k < 2; k++) {
      const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - k, 1));
      months.push([x.getUTCFullYear(), x.getUTCMonth() + 1]);
    }
  }
  for (const p of players) {
    const cached = getGame(p, id);
    if (cached) return { user: p, ...cached };
    for (const [y, mo] of months) {
      const d = await fetchJSON(`https://api.chess.com/pub/player/${encodeURIComponent(p.toLowerCase())}/games/${y}/${String(mo).padStart(2, "0")}`).catch(() => null);
      const g = (d?.games || []).find((x) => gameIdOf(x.url) === id);
      if (g) {
        if (!isFinished(g)) throw new Error("Cette partie est encore en cours : elle ne peut pas \xEAtre analys\xE9e.");
        if (g.rules !== "chess") throw new Error("Seules les parties d\u2019\xE9checs classiques sont prises en charge (pas les variantes).");
        return { user: p, s: summarize(g, p), pgn: g.pgn };
      }
    }
  }
  throw new Error("Partie introuvable dans les archives publiques. Une partie qui vient de se terminer peut mettre quelques minutes \xE0 appara\xEEtre.");
}

// ../native/lichess.mjs
var cloudPausedUntil = 0;
var tbPausedUntil = 0;
var lastCloud = 0;
var chain = Promise.resolve();
function serial(fn) {
  const p = chain.then(fn, fn);
  chain = p.catch(() => {
  });
  return p;
}
function normalizeCastle(fen, uci) {
  const board2 = fen.split(" ")[0];
  const rows = board2.split("/").map((r) => r.replace(/\d/g, (d) => ".".repeat(+d)));
  const at = (sq) => rows[8 - +sq[1]][sq.charCodeAt(0) - 97];
  const from = uci.slice(0, 2), to = uci.slice(2, 4);
  const p = at(from);
  if (p === "K" && from === "e1" || p === "k" && from === "e8") {
    const r = at(to);
    if (p === "K" && r === "R" || p === "k" && r === "r") {
      return from + (to[0] === "h" ? "g" : "c") + from[1];
    }
  }
  return uci;
}
async function cloudEval(fen, multiPv = 2) {
  if (Date.now() < cloudPausedUntil) return null;
  return serial(async () => {
    const wait = 250 - (Date.now() - lastCloud);
    if (wait > 0) await sleep(wait);
    lastCloud = Date.now();
    try {
      const d = await fetchJSON(`https://lichess.org/api/cloud-eval?fen=${encodeURIComponent(fen)}&multiPv=${multiPv}`, { retries: 0, timeout: 8e3 });
      if (!d || !d.pvs) return null;
      const lines2 = d.pvs.map((p) => {
        const moves = p.moves.split(" ");
        moves[0] = normalizeCastle(fen, moves[0]);
        return { pv: moves, cp: p.cp, mate: p.mate };
      });
      return { depth: d.depth, lines: lines2 };
    } catch (e) {
      if (e.status === 429) {
        cloudPausedUntil = Date.now() + 6e4;
        log("cloud-eval: 429, pause 60 s");
      }
      return null;
    }
  });
}
function pieceCount(fen) {
  return fen.split(" ")[0].replace(/[^a-zA-Z]/g, "").length;
}
async function tablebase(fen) {
  if (pieceCount(fen) > 7 || fen.split(" ")[2] !== "-" || Date.now() < tbPausedUntil) return null;
  try {
    const d = await fetchJSON(`https://tablebase.lichess.ovh/standard?fen=${encodeURIComponent(fen)}`, { retries: 1, timeout: 8e3 });
    if (!d || !d.category || d.category === "unknown") return null;
    return d;
  } catch (e) {
    if (e.status === 429) tbPausedUntil = Date.now() + 6e4;
    return null;
  }
}

// ../native/openings.mjs
var TSV_DIR = path_default.join(DATA_DIR, "openings");
var INDEX = path_default.join(DATA_DIR, "openings-index.json");
var epd = (fen) => fen.split(" ").slice(0, 4).join(" ");
var book = null;
function loadOpenings() {
  if (book) return book;
  const cached = readJSON(INDEX);
  if (cached && cached.v === 1) {
    book = new Map(Object.entries(cached.book));
    return book;
  }
  book = /* @__PURE__ */ new Map();
  if (!fs_default.existsSync(TSV_DIR)) {
    log("openings: base absente");
    return book;
  }
  for (const f of fs_default.readdirSync(TSV_DIR).filter((x) => x.endsWith(".tsv")).sort()) {
    const rows = fs_default.readFileSync(path_default.join(TSV_DIR, f), "utf8").split("\n").slice(1);
    for (const row of rows) {
      const [eco, name, pgn2] = row.split("	");
      if (!pgn2) continue;
      try {
        const g = new Chess();
        g.loadPgn(pgn2);
        const replay = new Chess();
        for (const m of g.history({ verbose: true })) {
          replay.move({ from: m.from, to: m.to, promotion: m.promotion });
          const k = epd(replay.fen());
          if (!book.has(k)) book.set(k, null);
        }
        book.set(epd(replay.fen()), [eco, name]);
      } catch {
      }
    }
  }
  writeJSON(INDEX, { v: 1, book: Object.fromEntries(book) });
  log("openings: index construit,", book.size, "positions");
  return book;
}
function bookInfo(fens) {
  const b = loadOpenings();
  const inBook = [];
  let opening = null;
  let still = fens[0].startsWith("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w");
  for (let i = 1; i < fens.length; i++) {
    const k = epd(fens[i]);
    still = still && b.has(k);
    inBook.push(still);
    const named = b.get(k);
    if (named) opening = { eco: named[0], name: named[1] };
  }
  return { inBook, opening };
}

// ../native/analysis.mjs
var DEPTH = 40;
var MAX_TIME = 5e3;
var LINES = 3;
var eloScale = (elo) => elo ? Math.max(0.65, Math.min(1, 0.6475 + 175e-6 * elo)) : 1;
var wpElo = (v, elo) => 50 + 50 * (2 / (1 + Math.exp(-368208e-8 * eloScale(elo) * v)) - 1);
function toWhite(s, turn) {
  const sgn = turn === "w" ? 1 : -1;
  if (s.mate != null) {
    const m = s.mate * sgn;
    return { mate: m, v: m > 0 ? 1e4 - m * 10 : -1e4 - m * 10 };
  }
  return { mate: null, v: Math.round(s.cp * sgn) };
}
function fmtScore(x) {
  if (!x) return "?";
  if (x.mate != null) return x.mate === 0 ? "#" : (x.mate > 0 ? "+" : "-") + "M" + Math.abs(x.mate);
  const p = x.v / 100;
  return (p > 0 ? "+" : "") + p.toFixed(1);
}
var posCache = /* @__PURE__ */ new Map();
async function analysePosition(engine2, fen, playedUci, opt = {}) {
  const depth = opt.depth || DEPTH;
  const key = `${fen}|${playedUci || ""}|${depth}|${opt.maxTime || MAX_TIME}|${opt.cloud !== false}|${opt.tb !== false}`;
  if (posCache.has(key)) return posCache.get(key);
  const g = new Chess(fen);
  const turn = g.turn();
  const legal = g.moves().length;
  const out = { fen, turn, legal, lines: [], played: null, source: "local", depth };
  if (g.isCheckmate()) {
    Object.assign(out, { terminal: "mate", eval: { mate: 0, v: turn === "w" ? -1e4 : 1e4 } });
  } else if (g.isStalemate() || g.isInsufficientMaterial()) {
    Object.assign(out, { terminal: "draw", eval: { mate: null, v: 0 } });
  } else {
    let done = false;
    if (opt.tb !== false) {
      const tb = await tablebase(fen);
      if (tb && tb.moves && tb.moves.length) {
        const conv = (m) => {
          const c = m.category;
          let s;
          if (/loss/.test(c) && !/blessed/.test(c)) s = m.dtm != null ? { mate: Math.ceil((Math.abs(m.dtm) + 1) / 2) } : { cp: 9e3 - Math.min(Math.abs(m.dtz || 0), 500) };
          else if (/win/.test(c) && !/cursed/.test(c)) s = m.dtm != null ? { mate: -Math.ceil(Math.abs(m.dtm) / 2) || -1 } : { cp: -(9e3 - Math.min(Math.abs(m.dtz || 0), 500)) };
          else s = { cp: 0 };
          return { uci: m.uci, pv: [m.uci], ...toWhite(s, turn) };
        };
        out.lines = tb.moves.slice(0, 2).map(conv);
        if (playedUci) {
          const pm = tb.moves.find((m) => m.uci === playedUci);
          if (pm) out.played = conv(pm);
        }
        out.source = "tablebase";
        out.depth = null;
        done = true;
      }
    }
    if (!done && opt.cloud !== false) {
      const ce = await cloudEval(fen, 2);
      if (ce && ce.depth >= 20 && ce.lines.length >= Math.min(2, legal)) {
        out.lines = ce.lines.map((l) => ({
          uci: l.pv[0],
          pv: l.pv,
          mate: l.mate ?? null,
          v: l.mate != null ? l.mate > 0 ? 1e4 - l.mate * 10 : -1e4 - l.mate * 10 : l.cp
        }));
        out.source = "cloud";
        out.depth = ce.depth;
        done = true;
      }
    }
    if (!done) {
      const r = await engine2.search(fen, { depth, maxTime: opt.maxTime || MAX_TIME, multipv: Math.min(LINES, legal), priority: opt.priority });
      out.lines = r.lines.map((l) => ({ uci: l.pv[0], pv: l.pv, ...toWhite(l, turn) }));
      out.depth = Math.max(...r.lines.map((l) => l.depth));
    }
    if (playedUci && !out.played) {
      const inLines = out.lines.find((l) => l.uci === playedUci);
      if (inLines) out.played = { ...inLines };
      else {
        const r = await engine2.search(fen, { depth, maxTime: opt.maxTime || MAX_TIME, multipv: 1, searchmoves: [playedUci], priority: opt.priority });
        const l = r.lines[0];
        out.played = l ? { uci: playedUci, pv: l.pv, ...toWhite(l, turn) } : null;
      }
    }
    out.eval = out.lines[0] ? { v: out.lines[0].v, mate: out.lines[0].mate } : { v: 0, mate: null };
  }
  posCache.set(key, out);
  if (posCache.size > 5e3) posCache.delete(posCache.keys().next().value);
  return out;
}
var BAD_CLASSES = ["inaccuracy", "mistake", "miss", "blunder"];
var LABELS = {
  book: "Th\xE9orique",
  brilliant: "Brillant",
  great: "Excellent",
  best: "Meilleur",
  excellent: "Tr\xE8s bien",
  good: "Bon",
  forced: "Forc\xE9",
  tricky: "D\xE9licat",
  inaccuracy: "Impr\xE9cision",
  mistake: "Erreur",
  miss: "Manqu\xE9",
  blunder: "Gaffe"
};
var PREC = (() => {
  const d = { k: 368208e-8, A: 103.1668, B: 0.04354, m: 0.3 };
  try {
    const f = JSON.parse(fs_default.readFileSync(new URL("../calibration/precision-formule.json", import.meta.url), "utf8"));
    return { k: f.k, A: f.A, B: f.B, m: f.m };
  } catch {
    return d;
  }
})();
var wpAcc = (v) => 50 + 50 * (2 / (1 + Math.exp(-PREC.k * v)) - 1);
var moveAccuracy = (loss) => Math.max(0, Math.min(100, PREC.A * Math.exp(-PREC.B * loss) - (PREC.A - 100)));
var material = (fen) => [...fen.split(" ")[0]].reduce((t, c) => t + ({ p: 1, n: 3, b: 3, r: 5, q: 9 }[c.toLowerCase()] || 0), 0);
var SAME_CP = 0;
var SAME_MAX = 200;
var TRICK_GAP = 15;
function gradeMove(ctx) {
  const { pos, next, uci, color, elo, inBook, prevGrade, prevMove } = ctx;
  const sign = color === "w" ? 1 : -1;
  const best = pos.lines[0];
  if (!best) return null;
  const isBest = best.uci === uci;
  let played = isBest ? best : pos.played;
  if (!isBest && next && next.eval) played = { ...played || {}, uci, v: next.eval.v, mate: next.eval.mate ?? null, pv: played?.pv || [uci] };
  if (!played) return null;
  const second = pos.lines[1];
  const W = (v) => wpElo(v, elo);
  const wpBest = W(sign * best.v);
  const wpPlayed = W(sign * played.v);
  const loss = isBest ? 0 : Math.max(0, wpBest - wpPlayed);
  const lossStd = isBest ? 0 : Math.max(0, wpAcc(sign * best.v) - wpAcc(sign * played.v));
  const clamp = (v) => Math.max(-1e3, Math.min(1e3, v));
  const cpLoss = isBest ? 0 : Math.max(0, sign * (clamp(best.v) - clamp(played.v)));
  const T = [2.5, 6, 12, 22];
  const recapture = !!(prevMove && prevMove.captured && prevMove.to === uci.slice(2, 4));
  const gap = second ? wpBest - W(sign * second.v) : 0;
  let cls;
  if (inBook && loss <= T[0]) cls = "book";
  else if (pos.legal === 1) cls = "forced";
  else if (loss <= 0.5 && wpPlayed >= 50 && (!second || W(sign * second.v) < 90) && isSacrificeWide(pos.fen, uci, prevMove) && material(pos.fen) > 8) cls = "brilliant";
  else if (isBest && second && gap >= 20 && wpBest >= 30 && !recapture) cls = "great";
  else if (isBest || cpLoss <= SAME_CP && Math.abs(best.v) <= SAME_MAX && best.mate == null && played.mate == null) cls = "best";
  else if (loss <= T[0]) cls = "excellent";
  else if (loss <= T[1]) cls = "good";
  else {
    cls = loss <= T[2] ? "inaccuracy" : loss <= T[3] ? "mistake" : "blunder";
    const missedMate = best.mate != null && sign * best.mate > 0 && !(played.mate != null && sign * played.mate > 0);
    const stdBest = wpAcc(sign * best.v), stdPlayed = wpAcc(sign * played.v);
    const prevBad = prevGrade && prevGrade.cls !== "book" && (prevGrade.loss || 0) >= 9;
    if (prevBad && stdBest >= 50 && stdPlayed >= 10 || missedMate && stdPlayed >= 40) cls = "miss";
  }
  const bm = best.mate != null ? sign * best.mate : null, pm = played.mate != null ? sign * played.mate : null;
  if (!isBest && bm > 0 && bm <= 3 && pm > 0 && pm >= bm + 1 && ["excellent", "good", "inaccuracy"].includes(cls)) cls = "miss";
  if (!isBest && pm != null && pm < 0 && pm >= -3 && !(bm != null && bm < 0) && ["excellent", "good", "inaccuracy", "miss"].includes(cls)) cls = "mistake";
  const nl = next?.lines || [];
  const oppGap = nl.length >= 2 ? wpAcc(-sign * nl[0].v) - wpAcc(-sign * nl[1].v) : 0;
  if ((cls === "good" || cls === "inaccuracy") && oppGap >= TRICK_GAP && !pos.lines.some((l) => l.uci === uci)) {
    const kind = trickKind(pos.fen, uci, prevMove);
    if (kind && trickKind(pos.fen, best.uci, prevMove) !== kind) cls = "tricky";
  }
  const grade = { cls, loss: +loss.toFixed(1), cpLoss, acc: +moveAccuracy(lossStd).toFixed(1), best: { uci: best.uci, fr: "" } };
  grade.comment = buildComment(pos, uci, cls, { best, played, second, loss, sign, prevTo: prevMove && prevMove.captured ? prevMove.to : null });
  grade.best.fr = grade.comment.bestFr;
  return grade;
}
function buildComment(pos, uci, cls, { best, played, second, loss, sign, prevTo: ctxPrevTo }) {
  const fen = pos.fen;
  const prevTo = ctxPrevTo;
  const me2 = describe(fen, uci, { forPlayedMove: true, prevTo });
  const b = describe(fen, best.uci, { prevTo });
  const lines2 = [];
  let title;
  const notes = (d) => d.notes.length ? " : " + d.notes.join(", ") : "";
  if (cls === "book") title = `${me2.fr} est un coup de th\xE9orie.`;
  else if (cls === "brilliant") title = `${me2.fr}!! Sacrifice juste : la pi\xE8ce peut \xEAtre prise, mais la position tient.`;
  else if (cls === "great") title = `${me2.fr} est le seul coup qui tient. Le 2e choix (${describe(fen, second.uci).fr}) donnait ${fmtScore(second)}.`;
  else if (cls === "tricky") title = `${me2.fr} est d\xE9licat : pas le meilleur coup, mais il tend un pi\xE8ge difficile \xE0 voir. Le meilleur \xE9tait ${b.fr} (${fmtScore(best)}).`;
  else if (cls === "forced") title = `${me2.fr} est forc\xE9 : c'\xE9tait le seul coup l\xE9gal.`;
  else if (cls === "best") title = `${me2.fr} est le meilleur coup.`;
  else if (cls === "excellent" || cls === "good") title = `${me2.fr} est ${cls === "excellent" ? "excellent" : "correct"}. Le meilleur \xE9tait ${b.fr} (${fmtScore(best)}).`;
  else {
    const what = { inaccuracy: "une impr\xE9cision", mistake: "une erreur", blunder: "une gaffe", miss: "une occasion manqu\xE9e" }[cls];
    title = `${me2.fr} est ${what} : tu perds ${Math.round(loss)} % de chances de gain.`;
    if (cls === "miss") lines2.push("L'adversaire venait de se tromper, et ce coup ne le punit pas.");
    let why = `Ton coup ${me2.fr}${notes(me2)}.`;
    if (played.pv && played.pv[1]) {
      const g = new Chess(fen);
      g.move(uciMove(uci));
      const pm = new Chess(fen).move(uciMove(uci));
      const reply = describe(g.fen(), played.pv[1], { prevTo: pm.captured ? pm.to : null });
      why += ` R\xE9ponse de l'adversaire : ${reply.fr}${notes(reply)}.`;
    }
    if (played.mate != null && sign * played.mate < 0) why += ` L'adversaire a un mat en ${Math.abs(played.mate)}.`;
    lines2.push(why);
  }
  if (BAD_CLASSES.includes(cls)) {
    let s = `Meilleur coup : ${b.fr}${notes(b)}.`;
    if (best.mate != null && sign * best.mate > 0) s += ` Mat en ${best.mate * sign} !`;
    lines2.push(s);
    if (best.pv && best.pv.length > 1) lines2.push("Suite : " + commentLine(fen, best.pv, 6, prevTo));
  }
  return { title, lines: lines2, bestFr: b.fr };
}
function playerAccuracy(accs) {
  if (!accs.length) return null;
  const mean = accs.reduce((s, a) => s + a, 0) / accs.length;
  const harm = accs.length / accs.reduce((s, a) => s + 1 / Math.max(a, 1), 0);
  return +(PREC.m * mean + (1 - PREC.m) * harm).toFixed(1);
}
var ELO_TABLE = [[30, 400], [40, 550], [50, 800], [60, 1100], [70, 1450], [80, 1850], [85, 2100], [90, 2400], [95, 2750], [100, 3100]];
var ELO_FORMULA;
function eloFormula() {
  if (ELO_FORMULA === void 0) {
    try {
      ELO_FORMULA = JSON.parse(fs_default.readFileSync(new URL("../calibration/elo-formule.json", import.meta.url), "utf8"));
    } catch {
      ELO_FORMULA = null;
    }
  }
  return ELO_FORMULA;
}
var ELO_FEATURES = {
  constante: () => 1,
  precision: (x) => x.accuracy - 60,
  // points de précision au-dessus de 60 %
  niveau: (x) => (x.realElo - 1500) / 1e3,
  // niveau du joueur (par 1000 Elo)
  resultat: (x) => x.result,
  // +1 gagné, 0 nulle, −1 perdu
  fautes: (x) => x.nMoves ? 10 * ((x.counts?.mistake || 0) + (x.counts?.miss || 0) + (x.counts?.blunder || 0)) / x.nMoves : 0
  // erreurs+occasions manquées+gaffes pour 10 coups
};
function playerResult(headers, c) {
  const r = headers?.Result;
  if (r === "1-0") return c === "w" ? 1 : -1;
  if (r === "0-1") return c === "w" ? -1 : 1;
  return 0;
}
function estimateElo(x) {
  const { accuracy, nMoves, realElo } = x;
  if (accuracy == null || nMoves < 5) return null;
  const f = eloFormula();
  if (f?.coefs && realElo) {
    let e = realElo;
    for (const [k, b] of Object.entries(f.coefs)) if (ELO_FEATURES[k]) e += b * ELO_FEATURES[k](x);
    return Math.round(Math.max(100, Math.min(3200, e)) / 50) * 50;
  }
  let elo = ELO_TABLE[0][1];
  for (let k = 1; k < ELO_TABLE.length; k++) {
    const [a0, e0] = ELO_TABLE[k - 1], [a1, e1] = ELO_TABLE[k];
    if (accuracy <= a1) {
      elo = accuracy <= a0 ? e0 : e0 + (accuracy - a0) / (a1 - a0) * (e1 - e0);
      break;
    }
    elo = e1;
  }
  return Math.round(elo / 50) * 50;
}
function parseGame(pgn2) {
  const g = new Chess();
  g.loadPgn(pgn2);
  const headers = g.getHeaders ? g.getHeaders() : g.header();
  const replay = new Chess(headers.FEN || void 0);
  const fens = [replay.fen()];
  const moves = [];
  for (const m of g.history({ verbose: true })) {
    const num = +replay.fen().split(" ")[5];
    const mv = replay.move({ from: m.from, to: m.to, promotion: m.promotion });
    moves.push({ san: mv.san, fr: sanFr(mv.san), uci: mv.from + mv.to + (mv.promotion || ""), from: mv.from, to: mv.to, color: mv.color, piece: mv.piece, captured: mv.captured || null, num });
    fens.push(replay.fen());
  }
  return { headers, fens, moves };
}
function summarize2(game, grades) {
  const out = { accuracy: {}, elo: {}, counts: { w: {}, b: {} } };
  for (const c of ["w", "b"]) {
    const mine = grades.map((gr, i) => ({ gr, m: game.moves[i] })).filter((x) => x.gr && x.m.color === c);
    out.accuracy[c] = playerAccuracy(mine.filter((x) => x.gr.cls !== "book").map((x) => x.gr.acc));
    const real = +(c === "w" ? game.headers?.WhiteElo : game.headers?.BlackElo) || null;
    for (const k of Object.keys(LABELS)) out.counts[c][k] = mine.filter((x) => x.gr.cls === k).length;
    out.elo[c] = estimateElo({ accuracy: out.accuracy[c], nMoves: mine.filter((x) => x.gr.cls !== "book").length, realElo: real, result: playerResult(game.headers, c), counts: out.counts[c] });
  }
  return out;
}
async function analyseGame(engine2, pgn2, opt, onStep, isCancelled) {
  const game = parseGame(pgn2);
  const { inBook, opening } = bookInfo(game.fens);
  const elo = { w: +game.headers.WhiteElo || null, b: +game.headers.BlackElo || null };
  const positions = [];
  const grades = [];
  const n = game.fens.length;
  let emitted = 0;
  const emit = () => {
    while (emitted < n && positions[emitted] && (emitted === n - 1 || positions[emitted + 1])) {
      const i = emitted++;
      const m = game.moves[i];
      let grade = null;
      if (m) {
        grade = gradeMove({ pos: positions[i], next: positions[i + 1], uci: m.uci, color: m.color, elo: elo[m.color], inBook: inBook[i], prevGrade: grades[i - 1], prevMove: game.moves[i - 1] });
        grades[i] = grade;
      }
      onStep({ i, pos: slimPos(positions[i]), grade });
    }
  };
  let next = 0;
  const worker = async () => {
    while (next < n) {
      if (isCancelled()) throw Object.assign(new Error("annul\xE9"), { cancelled: true });
      const i = next++;
      const m = game.moves[i];
      positions[i] = await analysePosition(engine2, game.fens[i], m ? m.uci : null, opt);
      emit();
    }
  };
  const width = Math.max(1, (engine2.size || 1) * 2);
  await Promise.all(Array.from({ length: width }, worker));
  if (isCancelled()) throw Object.assign(new Error("annul\xE9"), { cancelled: true });
  return { game, opening, positions: positions.map(slimPos), grades, summary: summarize2(game, grades) };
}
function regrade(game, positions) {
  const { inBook, opening } = bookInfo(game.fens);
  const elo = { w: +game.headers.WhiteElo || null, b: +game.headers.BlackElo || null };
  const grades = [];
  game.moves.forEach((m, i) => {
    grades[i] = gradeMove({ pos: positions[i], next: positions[i + 1], uci: m.uci, color: m.color, elo: elo[m.color], inBook: inBook[i], prevGrade: grades[i - 1], prevMove: game.moves[i - 1] });
  });
  return { grades, opening, summary: summarize2(game, grades) };
}
function slimPos(p) {
  const slim = (l) => l && { uci: l.uci, pv: (l.pv || []).slice(0, 12), v: l.v, mate: l.mate };
  return { fen: p.fen, turn: p.turn, legal: p.legal, source: p.source, depth: p.depth, terminal: p.terminal || null, eval: p.eval, lines: p.lines.map(slim), played: slim(p.played) };
}

// web/training.mjs
var KEY = "entrainement-v1";
var INTERVALS = [0, 1, 3, 7, 14, 30, 60];
var $2 = (id) => document.getElementById(id);
var esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
var today = () => {
  const d = /* @__PURE__ */ new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
var addDays = (day, n) => {
  const d = /* @__PURE__ */ new Date(day + "T12:00:00");
  d.setDate(d.getDate() + n);
  return fmtDay(d);
};
var fmtDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
var FAMILY_FR = {
  "King's Knight Opening": "Ouverture du cavalier roi",
  "Italian Game": "Partie italienne",
  "Ruy Lopez": "Partie espagnole",
  "Sicilian Defense": "D\xE9fense sicilienne",
  "French Defense": "D\xE9fense fran\xE7aise",
  "Caro-Kann Defense": "D\xE9fense Caro-Kann",
  "Scandinavian Defense": "D\xE9fense scandinave",
  "Queen's Gambit Declined": "Gambit dame refus\xE9",
  "Queen's Gambit Accepted": "Gambit dame accept\xE9",
  "Queen's Gambit": "Gambit dame",
  "Slav Defense": "D\xE9fense slave",
  "Semi-Slav Defense": "D\xE9fense semi-slave",
  "King's Indian Defense": "D\xE9fense est-indienne",
  "Nimzo-Indian Defense": "D\xE9fense nimzo-indienne",
  "Queen's Indian Defense": "D\xE9fense ouest-indienne",
  "Gr\xFCnfeld Defense": "D\xE9fense Gr\xFCnfeld",
  "English Opening": "Ouverture anglaise",
  "London System": "Syst\xE8me de Londres",
  "Queen's Pawn Game": "Partie du pion dame",
  "King's Pawn Game": "Partie du pion roi",
  "Scotch Game": "Partie \xE9cossaise",
  "Four Knights Game": "Partie des quatre cavaliers",
  "Three Knights Opening": "Partie des trois cavaliers",
  "Petrov's Defense": "D\xE9fense russe (Petrov)",
  "Philidor Defense": "D\xE9fense Philidor",
  "King's Gambit": "Gambit du roi",
  "King's Gambit Accepted": "Gambit du roi accept\xE9",
  "King's Gambit Declined": "Gambit du roi refus\xE9",
  "Vienna Game": "Partie viennoise",
  "Pirc Defense": "D\xE9fense Pirc",
  "Modern Defense": "D\xE9fense moderne",
  "Alekhine Defense": "D\xE9fense Alekhine",
  "Dutch Defense": "D\xE9fense hollandaise",
  "Benoni Defense": "D\xE9fense Benoni",
  "Modern Benoni": "Benoni moderne",
  "Benko Gambit": "Gambit Benko",
  "Catalan Opening": "Ouverture catalane",
  "R\xE9ti Opening": "Ouverture R\xE9ti",
  "Bishop's Opening": "Partie du fou",
  "Ponziani Opening": "Ouverture Ponziani",
  "Center Game": "Partie du centre",
  "Danish Gambit": "Gambit danois",
  "Evans Gambit": "Gambit Evans",
  "Englund Gambit": "Gambit Englund",
  "Budapest Defense": "Gambit de Budapest",
  "Trompowsky Attack": "Attaque Trompowsky",
  "Bird Opening": "Ouverture Bird",
  "Nimzowitsch Defense": "D\xE9fense Nimzowitsch",
  "Owen Defense": "D\xE9fense Owen",
  "Bogo-Indian Defense": "D\xE9fense bogo-indienne",
  "Indian Defense": "D\xE9fense indienne",
  "Old Indian Defense": "Ancienne d\xE9fense indienne",
  "Elephant Gambit": "Gambit de l'\xE9l\xE9phant",
  "Latvian Gambit": "Gambit letton",
  "Jobava London System": "Londres Jobava",
  "Colle System": "Syst\xE8me Colle",
  "Stonewall Attack": "Attaque Stonewall",
  "Polish Opening": "Ouverture polonaise",
  "Hungarian Opening": "Ouverture hongroise",
  "Van Geet Opening": "Ouverture Van Geet",
  "Zukertort Opening": "Ouverture Zukertort",
  "Rat Defense": "D\xE9fense du rat",
  "Robatsch Defense": "D\xE9fense Robatsch"
};
var famFr = (f) => FAMILY_FR[f] || f;
var KINDS = {
  // [français, féminin ?]
  Variation: ["variante", 1],
  Defense: ["d\xE9fense", 1],
  Attack: ["attaque", 1],
  Gambit: ["gambit", 0],
  System: ["syst\xE8me", 0],
  Countergambit: ["contre-gambit", 0],
  Opening: ["ouverture", 1],
  Line: ["ligne", 1],
  Formation: ["formation", 1],
  Trap: ["pi\xE8ge", 0],
  Counterattack: ["contre-attaque", 1],
  Game: ["partie", 1],
  Sacrifice: ["sacrifice", 0],
  Invitation: ["invitation", 1],
  Mate: ["mat", 0],
  Transfer: ["transfert", 0],
  Hybrid: ["hybride", 0]
};
var COMPLEMENTS = [
  // groupes de mots → complément
  [/^King's Bishop$/, "du fou roi"],
  [/^King's Knight$/, "du cavalier roi"],
  [/^Queen's Knight$/, "du cavalier dame"],
  [/^Queen's Bishop$/, "du fou dame"],
  [/^King's English$/, "anglaise du roi"],
  [/^Two Knights$/, "des deux cavaliers"],
  [/^Three Knights$/, "des trois cavaliers"],
  [/^Four Knights$/, "des quatre cavaliers"],
  [/^Four Pawns$/, "des quatre pions"],
  [/^Two Pawns$/, "des deux pions"],
  [/^Exchange$/, "d'\xE9change"],
  [/^Advance$/, "d'avance"],
  [/^Retreat$/, "de retraite"],
  [/^Endgame$/, "de finale"],
  [/^Queen's$/, "de la dame"],
  [/^King's$/, "du roi"],
  [/^Center$/, "du centre"],
  [/^Knight$/, "du cavalier"],
  [/^Bishop$/, "du fou"],
  [/^Queen$/, "de la dame"],
  [/^King$/, "du roi"],
  [/^Pawn$/, "du pion"],
  [/^Rook$/, "de la tour"],
  [/^Wing$/, "de l'aile"],
  [/^Move Order$/, "d'ordre de coups"],
  [/^Fianchetto$/, "fianchetto"],
  [/^Double$/, "double"]
];
var ADJ = {
  // [masculin, féminin]
  Classical: ["classique", "classique"],
  Modern: ["moderne", "moderne"],
  Closed: ["ferm\xE9", "ferm\xE9e"],
  Open: ["ouvert", "ouverte"],
  Normal: ["normal", "normale"],
  Accelerated: ["acc\xE9l\xE9r\xE9", "acc\xE9l\xE9r\xE9e"],
  Symmetrical: ["sym\xE9trique", "sym\xE9trique"],
  Central: ["central", "centrale"],
  Old: ["ancien", "ancienne"],
  Hungarian: ["hongrois", "hongroise"],
  Main: ["principal", "principale"],
  Delayed: ["retard\xE9", "retard\xE9e"],
  Reversed: ["invers\xE9", "invers\xE9e"],
  Deferred: ["diff\xE9r\xE9", "diff\xE9r\xE9e"],
  Traditional: ["traditionnel", "traditionnelle"],
  Improved: ["am\xE9lior\xE9", "am\xE9lior\xE9e"],
  Hyperaccelerated: ["hyper-acc\xE9l\xE9r\xE9", "hyper-acc\xE9l\xE9r\xE9e"],
  Quiet: ["calme", "calme"],
  Fast: ["rapide", "rapide"],
  Polish: ["polonais", "polonaise"],
  Finnish: ["finlandais", "finlandaise"],
  English: ["anglais", "anglaise"],
  French: ["fran\xE7ais", "fran\xE7aise"],
  Swiss: ["suisse", "suisse"],
  Norwegian: ["norv\xE9gien", "norv\xE9gienne"],
  Spanish: ["espagnol", "espagnole"],
  Russian: ["russe", "russe"],
  Dutch: ["hollandais", "hollandaise"],
  Danish: ["danois", "danoise"],
  Italian: ["italien", "italienne"],
  Austrian: ["autrichien", "autrichienne"],
  Swedish: ["su\xE9dois", "su\xE9doise"],
  German: ["allemand", "allemande"],
  Western: ["occidental", "occidentale"],
  American: ["am\xE9ricain", "am\xE9ricaine"],
  Yugoslav: ["yougoslave", "yougoslave"],
  Brazilian: ["br\xE9silien", "br\xE9silienne"],
  Mexican: ["mexicain", "mexicaine"]
};
function partFr(part) {
  let t = part.trim();
  const dfr = /\bDeferred$/.test(t);
  t = t.replace(/\s*\bDeferred$/, "");
  const acc = /\bAccepted$/.test(t), dec = /\bDeclined$/.test(t);
  t = t.replace(/\s*\b(Accepted|Declined)$/, "");
  if (/^Main ?[Ll]ine$/.test(t) || t === "Mainline") t = "Main Line";
  const words = t.split(/\s+/);
  let kind = null;
  if (KINDS[words.at(-1)] && words.length > 0) kind = KINDS[words.pop()];
  const names = [], comps = [], adjs = [];
  for (let k = 0; k < words.length; k++) {
    const two = words[k] + " " + (words[k + 1] || "");
    const c2 = COMPLEMENTS.find(([re]) => re.test(two));
    if (c2) {
      comps.push(c2[1]);
      k++;
      continue;
    }
    const c1 = COMPLEMENTS.find(([re]) => re.test(words[k]));
    if (c1) {
      comps.push(c1[1]);
      continue;
    }
    if (ADJ[words[k]]) {
      adjs.push(words[k]);
      continue;
    }
    names.push(words[k]);
  }
  const NAT = ["Polish", "Finnish", "English", "French", "Swiss", "Norwegian", "Spanish", "Russian", "Dutch", "Danish", "Italian", "Austrian", "Swedish", "German", "Western", "American", "Yugoslav", "Brazilian", "Mexican"];
  if (!kind && !names.length && (comps.length || adjs.length) && !(adjs.length > 1 && adjs.some((a) => NAT.includes(a)))) kind = KINDS.Variation;
  const end = (acc ? " accept\xE9" : dec ? " refus\xE9" : "") + (dfr ? " diff\xE9r\xE9" : "");
  if (!kind) {
    const simple = ["Reversed", "Accelerated", "Hyperaccelerated", "Double", "Delayed", "Old"];
    if (names.length === 1 && !comps.length && adjs.length && adjs.every((a) => simple.includes(a))) return [names[0], ...adjs.map((a) => ADJ[a]?.[0] || "double")].join(" ") + end;
    return words.join(" ") + end;
  }
  const fem = kind[1];
  adjs.sort((a, b) => (b === "Main") - (a === "Main"));
  const out = [kind[0], ...names, ...comps, ...adjs.map((a) => ADJ[a][fem ? 1 : 0])].join(" ");
  return out + (acc ? fem ? " accept\xE9e" : " accept\xE9" : dec ? fem ? " refus\xE9e" : " refus\xE9" : "") + (dfr ? fem ? " diff\xE9r\xE9e" : " diff\xE9r\xE9" : "");
}
function subFr(s) {
  const t = (s || "").split(", ").map(partFr).join(", ").replace(/\bwith\b/g, "avec").replace(/\band\b/g, "et").replace(/\b([NBRQK])([a-h1-8]?x?[a-h][1-8])/g, (m, p, r) => ({ N: "C", B: "F", R: "T", Q: "D", K: "R" })[p] + r);
  return /^[a-h][1-8x]/.test(t) ? t : t.replace(/^./, (c) => c.toUpperCase());
}
var lineName = (l) => (l.sub ? subFr(l.sub) : l.t && l.uci.length > 6 ? "Ligne sans nom" : "Ligne principale") + (l.tag ? " \xB7 " + l.tag : "");
var LINES2 = null;
var FAMPOP = {};
async function lines() {
  if (LINES2) return LINES2;
  const [ls, fp] = await Promise.all([
    fetch(new URL("openings-lines.json?v=" + (true ? "mxr8ovjq" : ""), import.meta.url)).then((r) => r.json()),
    fetch(new URL("openings-families.json", import.meta.url)).then((r) => r.json()).catch(() => ({}))
  ]);
  LINES2 = ls.map((l, id) => ({ id, ...l, base: l.uci.split(" "), uci: l.uci.split(" ") }));
  FAMPOP = fp;
  const same = /* @__PURE__ */ new Map();
  if (!LINES2.some((l) => l.tag)) {
    for (const l of LINES2) if (l.t) {
      const k = l.family + "|" + lineName(l);
      same.set(k, [...same.get(k) || [], l]);
    }
  }
  for (const grp of same.values()) if (grp.length > 1) for (const l of grp) {
    let i = l.uci.length - 1;
    for (let k = 0; k < l.uci.length; k++) if (!grp.some((o) => o !== l && l.uci.slice(0, k + 1).every((m, j) => o.uci[j] === m))) {
      i = k;
      break;
    }
    const mv = sanOf(l.uci.slice(0, i + 1), 99).split(" ").at(-1);
    l.tag = i % 2 === 0 ? mv : `${(i + 1) / 2}\u2026${mv}`;
  }
  for (const grp of same.values()) for (const l of grp) {
    const twin = grp.find((o) => o !== l && o.tag === l.tag);
    if (!twin) continue;
    for (const x of [l, twin]) {
      const i = x.uci.findIndex((m, j) => (l === x ? twin : l).uci[j] !== m);
      if (i < 0) continue;
      const mv = sanOf(x.uci.slice(0, i + 1), 99).split(" ").at(-1);
      x.tag = ((i % 2 === 0 ? mv : `${(i + 1) / 2}\u2026${mv}`) + " " + x.tag).replace(/^(\d+)\.(\S+) \1…/, "$1.$2 ");
    }
  }
  let changed = false;
  for (const r of ST.reps) {
    const keep = r.lines.filter((id) => LINES2[id]?.t);
    if (keep.length !== r.lines.length) {
      changed = true;
      r.lines = keep.length ? keep : defaultIds(LINES2, r.family);
    }
  }
  for (const k of Object.keys(ST.cards)) if (!LINES2[+k.split(":")[1]]?.t) {
    delete ST.cards[k];
    changed = true;
  }
  if (ST.v !== 2) {
    ST.v = 2;
    ST.cards = {};
    ST.notices = [];
    for (const r of ST.reps) r.lines = defaultIds(LINES2, r.family);
    changed = true;
  }
  if (changed) save();
  return LINES2;
}
function load() {
  try {
    return { ...defaults(), ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return defaults();
  }
}
function defaults() {
  return { reps: [], active: null, cards: {}, days: {}, notices: [], newPerDay: 2, reminder: "18:00" };
}
var ST = load();
function save() {
  localStorage.setItem(KEY, JSON.stringify(ST));
  pushWidget();
}
var repOf = (id) => ST.reps.find((r) => r.id === id);
var activeRep = () => repOf(ST.active) || ST.reps[0] || null;
var cardOf = (rep, lineId) => ST.cards[rep.id + ":" + lineId] ||= { box: 0, due: null, learned: false, ok: 0, ko: 0 };
var leavesMemo = { all: null, key: "", out: [] };
function leaves(all, ids) {
  const key = ids.join(",");
  if (leavesMemo.all === all && leavesMemo.key === key) return leavesMemo.out;
  const sel = ids.map((i) => all[i]).filter(Boolean);
  const prefixes = /* @__PURE__ */ new Set(), maxBase = /* @__PURE__ */ new Map();
  for (const o of sel) {
    let k = "";
    for (let j = 0; j < o.uci.length - 1; j++) {
      k += (j ? " " : "") + o.uci[j];
      prefixes.add(k);
    }
    const full = o.uci.join(" ");
    maxBase.set(full, Math.max(maxBase.get(full) || 0, o.base.length));
  }
  const out = sel.filter((l) => {
    const full = l.uci.join(" ");
    return !prefixes.has(full) && l.base.length >= maxBase.get(full);
  });
  leavesMemo = { all, key, out };
  return out;
}
function todo(rep, all) {
  const day = today();
  const ls = leaves(all, rep.lines);
  const due = ls.filter((l) => {
    const c = cardOf(rep, l.id);
    return c.learned && c.due && c.due <= day;
  });
  const learnedToday = ST.days[day]?.newIds?.length || 0;
  const fresh = ls.filter((l) => !cardOf(rep, l.id).learned).slice(0, Math.max(0, ST.newPerDay - learnedToday));
  return { due, fresh, total: ls.length, learned: ls.filter((l) => cardOf(rep, l.id).learned).length };
}
function streak() {
  let n = 0;
  let d = today();
  if (!ST.days[d]?.complete) d = addDays(d, -1);
  while (ST.days[d]?.complete) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}
function markActivity(extra = {}) {
  const day = today();
  const rec = ST.days[day] ||= { did: 0, newIds: [] };
  rec.did++;
  if (extra.newId != null) rec.newIds.push(extra.newId);
  const rep = activeRep();
  if (rep && LINES2) {
    const t = todo(rep, LINES2);
    if (!t.due.length && !t.fresh.length) rec.complete = true;
  }
  if (!rep) rec.complete = true;
  save();
}
function pushWidget() {
  const rep = activeRep();
  let due = 0;
  if (rep && LINES2) {
    const t = todo(rep, LINES2);
    due = t.due.length + t.fresh.length;
  }
  const done = !!ST.days[today()]?.complete, n = streak();
  const lastComplete = done ? today() : n > 0 ? addDays(today(), -1) : "";
  const state = { streak: n, today: today(), doneToday: done, lastComplete, due, opening: rep ? rep.title : "", reminder: ST.reminder };
  try {
    globalThis.AndroidApp?.setTrainingState(JSON.stringify(state));
  } catch {
  }
}
function explain2(fen, uci, all, history = []) {
  const g = new Chess(fen);
  try {
    g.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  } catch {
    return "";
  }
  const parts = [explainMove(fen, uci, history)];
  const named = all.find((l) => l.base.length === movesPlayed(fen) + 1 && samePos(l, g));
  const prev = history.length ? [...all].reverse().find((l) => l.base.length <= history.length && l.base.every((u, k) => history[k] === u)) : null;
  const same = prev && named && famFr(prev.family) === famFr(named.family) && (prev.sub || "") === (named.sub || "");
  if (named && !same) parts.push(`On arrive dans \xAB ${famFr(named.family)}${named.sub ? " \u2013 " + subFr(named.sub) : ""} \xBB.`);
  return parts.join(" ");
}
var movesPlayed = (fen) => (+fen.split(" ")[5] - 1) * 2 + (fen.split(" ")[1] === "b" ? 1 : 0);
function samePos(line, g) {
  const r = new Chess();
  for (const u of line.base) r.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  return r.fen().split(" ").slice(0, 4).join(" ") === g.fen().split(" ").slice(0, 4).join(" ");
}
var GLYPH = { k: "\u265A", q: "\u265B", r: "\u265C", b: "\u265D", n: "\u265E", p: "\u265F" };
function pieceNode(ch) {
  const color = ch === ch.toUpperCase() ? "w" : "b", type = ch.toLowerCase();
  const set = document.getElementById("pieceSet")?.value || "neo";
  const glyph = () => {
    const s = document.createElement("span");
    s.className = "pc " + color;
    s.textContent = GLYPH[type];
    return s;
  };
  if (set === "unicode") return glyph();
  const img = document.createElement("img");
  img.className = "pimg";
  img.draggable = false;
  img.src = `https://images.chesscomfiles.com/chess-themes/pieces/${set}/150/${color}${type}.png`;
  img.onerror = () => img.replaceWith(glyph());
  return img;
}
function markIcon({ color, sym }) {
  const d = sym === "\u2713" ? "M5.6 10.4l2.9 2.9 5.9-6.4" : "M6.6 6.6l6.8 6.8M13.4 6.6l-6.8 6.8";
  return `<svg class="gicon" viewBox="0 0 20 20"><circle cx="10" cy="10" r="10" fill="${color}"/><circle cx="10" cy="10" r="9.3" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="1.4"/><path fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="${d}"/></svg>`;
}
var AC = null;
var SFX_FILE = { move: "move-self", capture: "capture", ok: "correct", bad: "incorrect", win: "training-result-good" };
function sfx(name) {
  if (document.getElementById("sound") && !document.getElementById("sound").checked) return;
  if (SFX_FILE[name] && playFile(SFX_FILE[name])) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === "suspended") AC.resume();
    const t0 = AC.currentTime;
    const tone = (freq, start, dur, { type = "sine", vol = 0.18, to = null } = {}) => {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t0 + start);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + start + dur);
      g.gain.setValueAtTime(1e-4, t0 + start);
      g.gain.exponentialRampToValueAtTime(vol, t0 + start + 0.01);
      g.gain.exponentialRampToValueAtTime(1e-4, t0 + start + dur);
      o.connect(g).connect(AC.destination);
      o.start(t0 + start);
      o.stop(t0 + start + dur + 0.02);
    };
    const knock = (start, vol) => {
      const len = Math.floor(AC.sampleRate * 0.05), buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0);
      for (let k = 0; k < len; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / len, 4);
      const src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
      src.buffer = buf;
      f.type = "bandpass";
      f.frequency.value = 1100;
      f.Q.value = 1.2;
      g.gain.value = vol;
      src.connect(f).connect(g).connect(AC.destination);
      src.start(t0 + start);
      tone(220, start, 0.06, { vol: vol * 0.35, to: 140 });
    };
    if (name === "move") knock(0, 0.9);
    else if (name === "capture") {
      knock(0, 1.2);
      knock(0.07, 0.8);
    } else if (name === "ok") {
      tone(784, 0, 0.12, { vol: 0.12 });
      tone(1175, 0.08, 0.22, { vol: 0.12 });
    } else if (name === "bad") {
      tone(196, 0, 0.22, { type: "triangle", vol: 0.2 });
      tone(147, 0.12, 0.3, { type: "triangle", vol: 0.18 });
    } else if (name === "hint") tone(988, 0, 0.18, { vol: 0.08 });
    else if (name === "win") [523, 659, 784, 1047].forEach((f, k) => tone(f, k * 0.11, 0.35, { vol: 0.12 }));
  } catch {
  }
}
function confetti(host) {
  const box = document.createElement("div");
  box.className = "tr-confetti";
  const colors = ["#81b64c", "#ffc66d", "#5c8bb0", "#ff7769", "#f2f1ef", "#1baca6"];
  for (let k = 0; k < 46; k++) {
    const c = document.createElement("i");
    c.style.left = Math.random() * 100 + "%";
    c.style.background = colors[k % colors.length];
    c.style.setProperty("--dx", (Math.random() * 2 - 1) * 80 + "px");
    c.style.setProperty("--rot", Math.random() * 720 - 360 + "deg");
    c.style.animationDelay = Math.random() * 0.25 + "s";
    c.style.animationDuration = 0.9 + Math.random() * 0.8 + "s";
    box.appendChild(c);
  }
  host.appendChild(box);
  setTimeout(() => box.remove(), 2200);
}
var shake = (el) => {
  el.classList.remove("tr-shake");
  void el.offsetWidth;
  el.classList.add("tr-shake");
};
var MiniBoard = class {
  constructor(el, onMove) {
    this.el = el;
    this.onMove = onMove;
    this.flip = false;
    this.sel = null;
    this.fen = new Chess().fen();
    this.hl = [];
    this.arrow = null;
    this.mark = null;
    el.addEventListener("pointerdown", (e) => this.tap(e));
  }
  set(fen, { hl = [], arrow = null, mark = null } = {}) {
    this.anim = null;
    if (hl.length === 2 && this.fen && this.fen !== fen) {
      try {
        const prev = new Chess(this.fen);
        const m = prev.move({ from: hl[0], to: hl[1], promotion: "q" });
        if (m && prev.fen().split(" ")[0] === fen.split(" ")[0]) {
          this.anim = { from: hl[0], to: hl[1] };
          sfx(m.captured ? "capture" : "move");
        }
      } catch {
      }
    }
    this.fen = fen;
    this.hl = hl;
    this.arrow = arrow;
    this.mark = mark;
    this.sel = null;
    this.draw();
  }
  sqAt(e) {
    const r = this.el.getBoundingClientRect();
    const c = Math.floor((e.clientX - r.left) / r.width * 8), row = Math.floor((e.clientY - r.top) / r.height * 8);
    if (c < 0 || c > 7 || row < 0 || row > 7) return null;
    return "abcdefgh"[this.flip ? 7 - c : c] + (this.flip ? row + 1 : 8 - row);
  }
  tap(e) {
    if (!this.interactive) return;
    const sq = this.sqAt(e);
    if (!sq) return;
    const g = new Chess(this.fen);
    if (this.sel && this.sel !== sq) {
      const m = g.moves({ square: this.sel, verbose: true }).find((x) => x.to === sq);
      if (m) {
        const u = m.from + m.to + (m.promotion ? "q" : "");
        this.sel = null;
        this.onMove(u);
        return;
      }
    }
    const p = g.get(sq);
    this.sel = p && p.color === g.turn() ? sq : null;
    this.draw();
  }
  xy(sq) {
    const f = sq.charCodeAt(0) - 97, r = +sq[1];
    return [(this.flip ? 7 - f : f) + 0.5, (this.flip ? r - 1 : 8 - r) + 0.5];
  }
  draw() {
    const rows = this.fen.split(" ")[0].split("/").map((r) => r.replace(/\d/g, (d) => ".".repeat(+d)));
    const g = new Chess(this.fen);
    const dests = new Set(this.sel ? g.moves({ square: this.sel, verbose: true }).map((m) => m.to) : []);
    this.el.innerHTML = "";
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const fr2 = this.flip ? 7 - r : r, fc = this.flip ? 7 - c : c;
      const name = "abcdefgh"[fc] + (8 - fr2);
      const sq = document.createElement("div");
      sq.className = "sq " + ((fr2 + fc) % 2 === 0 ? "l" : "d");
      if (this.hl.includes(name)) sq.classList.add("hl");
      if (this.sel === name) sq.classList.add("sel");
      const ch = rows[fr2][fc];
      if (ch !== ".") sq.appendChild(pieceNode(ch));
      if (dests.has(name)) sq.insertAdjacentHTML("beforeend", '<span class="dot-move"></span>');
      if (this.mark && this.mark.sq === name) sq.insertAdjacentHTML("beforeend", `<span class="badge gi">${markIcon(this.mark)}</span>`);
      if (c === 0) sq.insertAdjacentHTML("beforeend", `<span class="coord rank">${8 - fr2}</span>`);
      if (r === 7) sq.insertAdjacentHTML("beforeend", `<span class="coord file">${"abcdefgh"[fc]}</span>`);
      this.el.appendChild(sq);
    }
    if (this.arrow) {
      const [x1, y1] = this.xy(this.arrow.slice(0, 2)), [x2, y2] = this.xy(this.arrow.slice(2, 4));
      const len = Math.hypot(x2 - x1, y2 - y1), k = (len - 0.35) / len;
      this.el.insertAdjacentHTML("beforeend", `<svg class="tarrow" viewBox="0 0 8 8"><defs><marker id="tHead" markerWidth="4" markerHeight="4" refX="2.2" refY="2" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L4,2 L0,4 z" fill="rgba(80,190,90,.9)"/></marker></defs>
        <line x1="${x1}" y1="${y1}" x2="${x1 + (x2 - x1) * k}" y2="${y1 + (y2 - y1) * k}" stroke="rgba(80,190,90,.9)" stroke-width=".18" stroke-linecap="round" marker-end="url(#tHead)"/></svg>`);
    }
    if (this.anim) {
      const [fx, fy] = this.xy(this.anim.from), [tx, ty] = this.xy(this.anim.to);
      const idx = Math.floor(ty) * 8 + Math.floor(tx);
      const sq = this.el.children[idx];
      const pc = sq?.querySelector(".pimg, .pc");
      if (pc && pc.animate) {
        sq.style.zIndex = 3;
        pc.animate([{ transform: `translate(${(fx - tx) * 100}%, ${(fy - ty) * 100}%)` }, { transform: "none" }], { duration: 170, easing: "cubic-bezier(.3,.7,.4,1)" }).finished.then(() => {
          sq.style.zIndex = "";
        }).catch(() => {
        });
      }
      this.anim = null;
    }
  }
};
var board = null;
var session = null;
function shell() {
  const root = $2("tab-training");
  root.innerHTML = `
    <div id="trMain" class="tr-main"></div>
    <div id="trEx" class="tr-ex hidden">
      <div class="tr-top"><button id="trExBack" class="tr-icon" aria-label="Retour">\u2190</button><div class="tr-title" id="trExTitle"></div><span class="tr-icon"></span></div>
      <div class="tr-coach"><div class="tr-avatar">\u265E</div><div class="tr-bubble" id="trMsg"></div></div>
      <div class="tr-board board" id="trBoard"></div>
      <div class="tr-moves" id="trMoves"></div>
      <div class="tr-prog"><div class="tr-prog-label" id="trProgLabel"></div><div class="tr-bar"><div id="trProgFill"></div></div></div>
      <div class="tr-actions" id="trActions"></div>
    </div>`;
  board = new MiniBoard($2("trBoard"), (u) => session?.onUser(u));
  $2("trExBack").onclick = () => home();
}
function thumb(uci, flip = false) {
  const rows = fenAt(uci, uci.length).split(" ")[0].split("/").map((r) => r.replace(/\d/g, (d) => ".".repeat(+d)));
  const el = document.createElement("div");
  el.className = "tr-mini";
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const fr2 = flip ? 7 - r : r, fc = flip ? 7 - c : c;
    const sq = document.createElement("div");
    sq.className = "sq " + ((fr2 + fc) % 2 === 0 ? "l" : "d");
    const ch = rows[fr2][fc];
    if (ch !== ".") sq.appendChild(pieceNode(ch));
    el.appendChild(sq);
  }
  return el;
}
function header() {
  const n = streak();
  const done = !!ST.days[today()]?.complete;
  const hs = $2("hdrStreak");
  if (hs) {
    hs.innerHTML = `<span class="fl">\u{1F525}</span><b>${n}</b>`;
    hs.classList.toggle("done", done);
    hs.title = `${n} jour${n > 1 ? "s" : ""} d'affil\xE9e`;
  }
  const el = $2("trToday");
  if (!el) return;
  const rep = activeRep();
  if (!rep || !LINES2) {
    el.textContent = "";
    return;
  }
  const t = todo(rep, LINES2);
  const left = t.due.length + t.fresh.length;
  el.innerHTML = done ? "\u2705 Fait aujourd'hui" : `${left} \xE0 faire aujourd'hui`;
}
async function home() {
  const all = await lines();
  session = null;
  document.body.classList.remove("tr-full");
  $2("trEx").classList.add("hidden");
  $2("trMain").classList.remove("hidden");
  const rep = activeRep();
  if (!rep) {
    header();
    return pickOpening();
  }
  const t = todo(rep, all);
  const ls = leaves(all, rep.lines);
  const n = streak();
  const done = !!ST.days[today()]?.complete;
  const left = t.due.length + t.fresh.length;
  const fresh = ls.filter((l) => !cardOf(rep, l.id).learned).length;
  const notices = ST.notices.filter((x) => x.rep === rep.id).slice(-3).reverse();
  const m = $2("trMain");
  m.innerHTML = `
    <div class="tr-streakbar ${done ? "done" : ""}"><span class="fl">\u{1F525}</span><div><b>${n} jour${n > 1 ? "s" : ""}</b> d'affil\xE9e<div class="small" id="trToday"></div></div></div>
    <div class="tr-hero" id="trHero">
      <div class="tr-hero-thumb"></div>
      <div class="tr-hero-txt">
        <div class="tr-kicker">Ton ouverture \xB7 ${rep.color === "w" ? "Blancs" : "Noirs"}</div>
        <div class="tr-hero-title">${esc(rep.title)}</div>
        <div class="tr-bar"><div style="width:${t.total ? Math.round(100 * t.learned / t.total) : 0}%"></div></div>
        <div class="small muted">${t.learned}/${t.total} variantes apprises</div>
      </div>
    </div>
    <div class="tr-cards">
      <button class="tr-tile" id="trPlay"><span class="ic">\u2694\uFE0F</span><b>Jouer contre l'adversaire</b><span class="muted">Une variante au hasard</span></button>
      <button class="tr-tile" id="trMore"><span class="ic">\u2795</span><b>Ajouter des variantes</b><span class="muted">${ls.length} dans ton r\xE9pertoire</span></button>
      <button class="tr-tile" id="trChange"><span class="ic">\u{1F4DA}</span><b>Autre ouverture</b><span class="muted">La biblioth\xE8que</span></button>
    </div>
    ${notices.map((x) => `<div class="tr-notice"><span>\u265F ${esc(x.text)}</span><button data-line="${x.line}">R\xE9viser</button></div>`).join("")}
    <div class="tr-sec"><span>Variantes <span class="count">${ls.length}</span></span></div>
    <div class="tr-list">${ls.map((l) => {
    const c = cardOf(rep, l.id);
    const st = !c.learned ? '<span class="tag new">Nouvelle</span>' : c.due <= today() ? '<span class="tag due">\xC0 r\xE9viser</span>' : `<span class="tag ok">Niveau ${c.box}</span>`;
    return `<div class="tr-line" data-line="${l.id}"><div class="tr-line-txt"><div class="nm">${esc(lineName(l))}</div><div class="muted small">${sanLazy(l, "uci", 40)}</div></div>${st}</div>`;
  }).join("")}</div>
    <div class="tr-sec"><span>R\xE9glages</span></div>
    ${remindHtml()}
    <div class="tr-sticky">${fresh ? `<button class="btn3d" id="trCourse">Apprendre les variantes \xB7 ${fresh} restante${fresh > 1 ? "s" : ""}</button>` : ""}
      ${!fresh || t.due.length ? `<button class="${fresh ? "tr-act tr-act-wide" : "btn3d"}" id="trDaily">${t.due.length ? `R\xE9visions du jour \xB7 ${t.due.length}` : done ? "\u2705 Fait pour aujourd'hui \xB7 r\xE9viser encore" : "R\xE9viser"}</button>` : ""}</div>`;
  $2("trHero").querySelector(".tr-hero-thumb").appendChild(thumb(ls[0]?.uci || [], rep.color === "b"));
  header();
  if ($2("trDaily")) $2("trDaily").onclick = () => t.due.length ? startDaily({ reviewsOnly: true }) : left ? startDaily() : startPlay(rep);
  if ($2("trCourse")) $2("trCourse").onclick = () => startCourse(rep);
  $2("trPlay").onclick = () => startPlay(rep);
  $2("trMore").onclick = () => pickVariants(rep.family);
  $2("trChange").onclick = pickOpening;
  m.querySelectorAll(".tr-line").forEach((el) => el.onclick = () => {
    const l = all[+el.dataset.line];
    if (cardOf(rep, l.id).learned) startLearn(rep, l, { review: true });
    else startCourse(rep, l);
  });
  m.querySelectorAll(".tr-notice button").forEach((b) => b.onclick = () => {
    const l = all[+b.dataset.line];
    startLearn(rep, l, { review: cardOf(rep, l.id).learned });
  });
  bindRemind();
  fillSan(m, all);
}
var sanLazy = (l, k, max) => sanMemo.has(max + "|" + l[k].join(" ")) ? esc(sanOf(l[k], max)) : `<span class="tr-san" data-l="${l.id}" data-k="${k}" data-m="${max}">\u2026</span>`;
function fillSan(root, all) {
  const todoEls = [...root.querySelectorAll(".tr-san")];
  let i = 0;
  const step2 = () => {
    if (!root.isConnected) return;
    const t = performance.now();
    while (i < todoEls.length && performance.now() - t < 12) {
      const el = todoEls[i++];
      if (el.isConnected) el.replaceWith(sanOf(all[+el.dataset.l][el.dataset.k], +el.dataset.m));
    }
    if (i < todoEls.length) setTimeout(step2, 0);
  };
  setTimeout(step2, 0);
}
function remindHtml() {
  return `<div class="tr-card tr-remind">${globalThis.AndroidApp ? `<label>\u{1F514} Rappel chaque jour \xE0 <input type="time" id="trRemind" value="${ST.reminder}"></label>` : ""}
    <label>\u{1F195} Nouvelles variantes par jour <select id="trNew">${[1, 2, 3, 5].map((n) => `<option ${n === ST.newPerDay ? "selected" : ""}>${n}</option>`).join("")}</select></label></div>`;
}
function bindRemind() {
  if ($2("trRemind")) $2("trRemind").onchange = (e) => {
    ST.reminder = e.target.value || "18:00";
    save();
    try {
      globalThis.AndroidApp?.setReminder(ST.reminder);
    } catch {
    }
  };
  $2("trNew").onchange = (e) => {
    ST.newPerDay = +e.target.value;
    save();
    home();
  };
}
var sanMemo = /* @__PURE__ */ new Map();
function sanOf(uci, max = 12) {
  const mk = max + "|" + uci.join(" ");
  if (!sanMemo.has(mk)) sanMemo.set(mk, sanOfRaw(uci, max));
  return sanMemo.get(mk);
}
function sanOfRaw(uci, max) {
  const g = new Chess();
  const out = [];
  for (const [i, u] of uci.slice(0, max).entries()) {
    const m = g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    out.push((i % 2 === 0 ? `${i / 2 + 1}.` : "") + sanFrSimple(m.san));
  }
  return out.join(" ") + (uci.length > max ? " \u2026" : "");
}
var sanFrSimple = (san) => san.replace(/N/g, "C").replace(/B/g, "F").replace(/R/g, "T").replace(/Q/g, "D").replace(/K/g, "R");
var BOARD_ICON = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path fill="currentColor" d="M3.5 3.5h4.25v4.25H3.5zM12 3.5h4.25v4.25H12zM7.75 7.75H12V12H7.75zM16.25 7.75h4.25V12h-4.25zM3.5 12h4.25v4.25H3.5zM12 12h4.25v4.25H12zM7.75 16.25H12v4.25H7.75zM16.25 16.25h4.25v4.25h-4.25z"/></svg>';
async function pickOpening() {
  const all = await lines();
  const fams = /* @__PURE__ */ new Map();
  for (const l of all) {
    const f = fams.get(l.family) || { family: l.family, n: 0, first: l, pop: FAMPOP[l.family] || 0 };
    if (l.t) {
      f.n++;
      if (!FAMPOP[l.family]) f.pop = Math.max(f.pop, l.pop || 0);
    }
    if (l.base.length < f.first.base.length || !l.sub && f.first.sub) f.first = l;
    fams.set(l.family, f);
  }
  const list = [...fams.values()].filter((f) => f.n).sort((a, b) => b.pop - a.pop || b.n - a.n);
  document.body.classList.remove("tr-full");
  $2("trEx").classList.add("hidden");
  $2("trMain").classList.remove("hidden");
  const m = $2("trMain");
  const has = !!activeRep();
  m.innerHTML = `
    <div class="tr-pagehead">${has ? '<button class="tr-icon" id="trBack" aria-label="Retour">\u2190</button>' : ""}<div><div class="tr-hero-title">Apprendre une ouverture</div><div class="muted small">Choisis-en une : tu apprendras ses variantes en les jouant toi-m\xEAme, puis tu les r\xE9viseras chaque jour.</div></div></div>
    <div class="tr-searchrow">
      <input id="trSearch" class="tr-search" placeholder="\u{1F50D} Chercher (italienne, sicilienne, Londres\u2026)" autocomplete="off">
      <button class="tr-boardbtn" id="trBoardBtn" aria-label="Chercher en jouant les coups sur un plateau" title="Chercher avec un plateau">${BOARD_ICON}</button>
    </div>
    <div class="tr-spanel hidden" id="trSPanel">
      <div class="muted small">Joue les coups sur le plateau (les deux camps) : les ouvertures correspondantes s'affichent en dessous.</div>
      <div class="tr-board board tr-sboard" id="trSBoard"></div>
      <div class="tr-smoves" id="trSMoves"></div>
      <div class="tr-sbtns"><button class="tr-act" id="trSUndo"><span class="ic">\u21B6</span><span>Annuler</span></button><button class="tr-act" id="trSReset"><span class="ic">\u27F2</span><span>D\xE9but</span></button><button class="tr-act" id="trSFlip"><span class="ic">\u21C5</span><span>Retourner</span></button></div>
      <div class="tr-snext" id="trSNext"></div>
    </div>
    <div class="tr-list" id="trSRes"></div>
    <div class="tr-grid" id="trFams"></div>`;
  const played = [];
  const sb = new MiniBoard($2("trSBoard"), (u) => {
    played.push(u);
    refreshBoard();
    draw();
  });
  sb.interactive = true;
  const refreshBoard = () => {
    const last = played.at(-1);
    sb.set(fenAt(played, played.length), { hl: last ? [last.slice(0, 2), last.slice(2, 4)] : [] });
    $2("trSMoves").textContent = played.length ? sanOf(played, 99) : "Position de d\xE9part";
  };
  $2("trBoardBtn").onclick = () => {
    const open = $2("trSPanel").classList.toggle("hidden") === false;
    $2("trBoardBtn").classList.toggle("on", open);
    if (open) refreshBoard();
    draw();
  };
  $2("trSUndo").onclick = () => {
    played.pop();
    refreshBoard();
    draw();
  };
  $2("trSReset").onclick = () => {
    played.length = 0;
    refreshBoard();
    draw();
  };
  $2("trSFlip").onclick = () => {
    sb.flip = !sb.flip;
    refreshBoard();
  };
  const byMoves = (q) => {
    const res = $2("trSRes"), nx = $2("trSNext");
    const on = !$2("trSPanel").classList.contains("hidden") && played.length > 0;
    res.innerHTML = "";
    nx.innerHTML = "";
    if ($2("trSPanel").classList.contains("hidden")) return false;
    const n = played.length;
    const match = all.filter((l) => l.t && l.uci.length >= n && played.every((u, k) => l.uci[k] === u) && (!q || (famFr(l.family) + " " + l.family + " " + lineName(l)).toLowerCase().includes(q)));
    const next = /* @__PURE__ */ new Map();
    for (const l of match) if (l.uci[n]) next.set(l.uci[n], (next.get(l.uci[n]) || 0) + (l.pop || 0) + 1);
    const g0 = new Chess(fenAt(played, n));
    const chips = [...next].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([u]) => {
      let san = "";
      try {
        san = sanFrSimple(new Chess(g0.fen()).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san);
      } catch {
      }
      return `<button class="tr-chip" data-u="${u}">${esc(san)}</button>`;
    });
    if (chips.length) nx.innerHTML = `<span class="muted small">Coups les plus jou\xE9s ici :</span> ${chips.join("")}`;
    nx.querySelectorAll(".tr-chip").forEach((b) => b.onclick = () => {
      played.push(b.dataset.u);
      refreshBoard();
      draw();
    });
    if (!on) return false;
    const here = [...all].filter((l) => l.base.length <= n && l.base.every((u, k) => played[k] === u)).sort((a, b) => b.base.length - a.base.length)[0];
    const top = [...match].sort((a, b) => (b.pop || 0) - (a.pop || 0) || a.base.length - b.base.length);
    res.innerHTML = `<div class="tr-sec"><span>${here ? "Tu es dans : " + esc(famFr(here.family) + (here.sub ? " \u2013 " + subFr(here.sub) : "")) : "Position hors des ouvertures connues"}</span><span class="muted small">${match.length} variante${match.length > 1 ? "s" : ""}</span></div>` + (top.length ? top.slice(0, 40).map((l) => `<button class="tr-line" data-line="${l.id}"><div class="tr-line-txt"><div class="nm">${esc(famFr(l.family))}${l.sub ? " \u2013 " + esc(subFr(l.sub)) : ""}</div><div class="muted small">${esc(sanOf(l.base, 14))} \xB7 ${Math.ceil(l.uci.length / 2)} coup${l.uci.length > 2 ? "s" : ""}</div></div>${popTag(l, top[0])}</button>`).join("") : '<div class="muted">Aucune variante de la biblioth\xE8que ne passe par ces coups.</div>');
    res.querySelectorAll(".tr-line").forEach((b) => b.onclick = () => {
      const l = all[+b.dataset.line];
      pickVariants(l.family, l.id);
    });
    return true;
  };
  const draw = () => {
    const q = $2("trSearch").value.trim().toLowerCase();
    const g = $2("trFams");
    g.innerHTML = "";
    if (byMoves(q)) return;
    for (const f of list.filter((x) => !q || (famFr(x.family) + " " + x.family).toLowerCase().includes(q)).slice(0, q ? 60 : 36)) {
      const c = document.createElement("button");
      c.className = "tr-op";
      const box = document.createElement("div");
      box.className = "tr-op-thumb";
      box.appendChild(thumb(f.first.uci));
      box.insertAdjacentHTML("beforeend", '<span class="tr-playbtn">\u25B6</span>');
      c.appendChild(box);
      c.insertAdjacentHTML("beforeend", `<div class="tr-op-name">${esc(famFr(f.family))}</div><div class="muted small">${f.n} variante${f.n > 1 ? "s" : ""}</div>`);
      c.onclick = () => pickVariants(f.family);
      g.appendChild(c);
    }
    if (!g.children.length) g.innerHTML = '<div class="muted">Aucune ouverture trouv\xE9e.</div>';
  };
  $2("trSearch").oninput = draw;
  if (has) $2("trBack").onclick = home;
  draw();
}
function popTag(l, top) {
  if (!l.pop || !top?.pop) return '<span class="tr-popu muted small">rare</span>';
  const n = l.pop >= 10 ? Math.round(l.pop) + " %" : l.pop >= 1 ? l.pop.toFixed(1).replace(".", ",") + " %" : "< 1 %";
  return `<span class="tr-popu small" title="Chance de tomber sur cette ligne (choix de l'adversaire, d'apr\xE8s Lichess)"><i style="width:${Math.max(6, Math.round(100 * l.pop / top.pop))}%"></i>${n}</span>`;
}
function defaultIds(all, family) {
  return all.filter((l) => l.family === family && l.t).sort((a, b) => (b.pop || 0) - (a.pop || 0) || a.uci.length - b.uci.length).slice(0, 20).map((l) => l.id);
}
async function pickVariants(family, focus = null) {
  const all = await lines();
  const fl = all.filter((l) => l.family === family && l.t).sort((a, b) => (b.pop || 0) - (a.pop || 0) || a.uci.length - b.uci.length);
  const def = new Set(defaultIds(all, family));
  const guess = /Defense|Defence|Countergambit/.test(family) ? "b" : "w";
  const existing0 = ST.reps.find((r) => r.family === family);
  const chosen = new Set(existing0 ? existing0.lines : def);
  fl.sort((a, b) => chosen.has(b.id) - chosen.has(a.id));
  const m = $2("trMain");
  m.innerHTML = `
    <div class="tr-pagehead"><button class="tr-icon" id="trBack" aria-label="Retour">\u2190</button><div class="tr-hero-title">${esc(famFr(family))}</div></div>
    <div class="tr-seg"><label><input type="radio" name="trCol" value="w" ${guess === "w" ? "checked" : ""}><span>\u2654 Avec les Blancs</span></label>
    <label><input type="radio" name="trCol" value="b" ${guess === "b" ? "checked" : ""}><span>\u265A Avec les Noirs</span></label></div>
    <div class="tr-sec"><span>Variantes \xE0 apprendre</span><span class="muted small" id="trCount"></span></div>
    <div class="muted small" style="margin:-4px 2px 8px">Class\xE9es selon ta chance de tomber dessus : seuls les choix de l'adversaire comptent (parties Lichess 1600+). Chaque ligne va jusqu'\xE0 la fin de la th\xE9orie.</div>
    <div class="tr-list">${fl.map((l) => `<label class="tr-line"><input type="checkbox" value="${l.id}" ${def.has(l.id) ? "checked" : ""}><div class="tr-line-txt"><div class="nm">${esc(lineName(l))}</div><div class="muted small">${sanLazy(l, "base", 40)} \xB7 ${Math.ceil(l.uci.length / 2)} coup${l.uci.length > 2 ? "s" : ""}</div></div>${popTag(l, fl[0])}</label>`).join("")}</div>
    <div class="tr-sticky"><button class="btn3d" id="trSave">Apprendre cette ouverture</button></div>`;
  const count = () => {
    $2("trCount").textContent = `${m.querySelectorAll("input[type=checkbox]:checked").length} coch\xE9e(s)`;
  };
  m.querySelectorAll("input[type=checkbox]").forEach((c) => c.onchange = count);
  const existing = ST.reps.find((r) => r.family === family);
  if (existing) {
    m.querySelectorAll("input[type=checkbox]").forEach((c) => c.checked = existing.lines.includes(+c.value));
    m.querySelector(`input[name=trCol][value=${existing.color}]`).checked = true;
  }
  if (focus != null) {
    const c = m.querySelector(`input[type=checkbox][value="${focus}"]`);
    if (c) {
      c.checked = true;
      c.closest(".tr-line").classList.add("tr-focus");
      setTimeout(() => c.closest(".tr-line").scrollIntoView({ block: "center" }), 50);
    }
  }
  count();
  fillSan(m, all);
  $2("trBack").onclick = pickOpening;
  $2("trSave").onclick = () => {
    const ids = [...m.querySelectorAll("input[type=checkbox]:checked")].map((c) => +c.value);
    if (!ids.length) return;
    const color = m.querySelector("input[name=trCol]:checked").value;
    const rep = existing || { id: "r" + Date.now(), family };
    Object.assign(rep, { title: famFr(family), color, lines: ids });
    if (!existing) ST.reps.push(rep);
    ST.active = rep.id;
    save();
    home();
  };
}
function openEx(title) {
  document.body.classList.add("tr-full");
  window.scrollTo(0, 0);
  $2("trMain").classList.add("hidden");
  $2("trEx").classList.remove("hidden");
  $2("trExTitle").textContent = title;
  board.flip = activeRep()?.color === "b";
  board.interactive = false;
  progress("", 0);
}
var msg = (html, cls = "") => {
  const el = $2("trMsg");
  el.className = "tr-bubble " + cls;
  const turn = (board?.fen || "").split(" ")[1];
  const head = cls === "good" ? `<span class="bi">${markIcon({ color: "#81b64c", sym: "\u2713" })}</span> Bien jou\xE9` : cls === "bad" ? `<span class="bi">${markIcon({ color: "#ca3431", sym: "\u2717" })}</span> Pas tout \xE0 fait` : `<span class="sw ${turn === "b" ? "b" : "w"}"></span> Trait aux ${turn === "b" ? "Noirs" : "Blancs"}`;
  el.innerHTML = `<div class="tr-bubble-h">${head}</div><div>${html}</div>`;
  el.classList.remove("tr-pop");
  void el.offsetWidth;
  el.classList.add("tr-pop");
};
var progress = (label, frac) => {
  $2("trProgLabel").textContent = label;
  $2("trProgFill").style.width = `${Math.round(Math.max(0, Math.min(1, frac)) * 100)}%`;
};
var actions = (btns) => {
  const el = $2("trActions");
  el.innerHTML = "";
  for (const [label, fn, primary] of btns) {
    if (label === "Quitter") continue;
    const b = document.createElement("button");
    b.onclick = fn;
    if (primary) {
      b.className = "btn3d";
      b.textContent = label;
    } else {
      b.className = "tr-act";
      const mm = label.match(/^(\S+)\s+(.+)$/);
      if (mm && !/[A-Za-zÀ-ÿ]/.test(mm[1])) b.innerHTML = `<span class="ic">${mm[1]}</span><span>${esc(mm[2])}</span>`;
      else b.innerHTML = `<span>${esc(label)}</span>`;
    }
    el.appendChild(b);
  }
};
function movesBar(uci, upto) {
  const g = new Chess();
  const out = [];
  uci.slice(0, upto).forEach((u, i) => {
    const m = g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    out.push((i % 2 === 0 ? `<b>${i / 2 + 1}.</b>` : "") + sanFrSimple(m.san));
  });
  $2("trMoves").innerHTML = out.join(" ");
}
var fenAt = (uci, n) => {
  const g = new Chess();
  for (const u of uci.slice(0, n)) g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  return g.fen();
};
var sleep2 = (ms) => new Promise((r) => setTimeout(r, ms));
async function startLearn(rep, line, { review = false, queue = null, course = null } = {}) {
  await lines();
  if (cardOf(rep, line.id).grow) review = false;
  line = partLine(rep, line);
  openEx(`${review ? "R\xE9vision" : "Apprendre"} \xB7 ${lineName(line)}`);
  return quiz(rep, line, { learning: !review, queue, course });
}
async function startCourse(rep, first = null) {
  const all = await lines();
  const ls = leaves(all, rep.lines);
  const n = ls.length;
  const run = (pref) => {
    const rest = ls.filter((l2) => !cardOf(rep, l2.id).learned);
    const l = (pref && rest.includes(pref) ? pref : null) || rest[0];
    if (!l) return home();
    const k = ls.filter((x) => cardOf(rep, x.id).learned).length + 1;
    startLearn(rep, l, { queue: rest.length > 1 ? [() => run()] : null, course: { k, n } });
  };
  run(first);
}
var myPlies = (rep, line) => line.uci.map((u, k) => k % 2 === 0 === (rep.color === "w") ? k : -1).filter((k) => k >= 0);
var CHUNK = 4;
function partLine(rep, line) {
  const mine = myPlies(rep, line);
  const part = Math.min(mine.length, cardOf(rep, line.id).part || CHUNK);
  if (part >= mine.length) return line;
  return { ...line, uci: line.uci.slice(0, mine[part - 1] + 1), partial: { part, total: mine.length } };
}
var MASTERY = 2;
function quiz(rep, line, { learning = false, queue = null, course = null, run = 1, streak: streak2 = 0, firstErrors = null } = {}) {
  const replay = learning && run > 1;
  const N2 = line.uci.length;
  const card = cardOf(rep, line.id);
  const all = LINES2 || [];
  const mine = myPlies(rep, line);
  const why = (k) => esc(explain2(fenAt(line.uci, k), line.uci[k], all, line.uci.slice(0, k)));
  const sanAt = (k) => {
    const g = new Chess(fenAt(line.uci, k));
    return sanFrSimple(g.move({ from: line.uci[k].slice(0, 2), to: line.uci[k].slice(2, 4), promotion: line.uci[k][4] }).san);
  };
  const lastOf = (k) => k ? [line.uci[k - 1].slice(0, 2), line.uci[k - 1].slice(2, 4)] : [];
  const missed = [];
  let errorsFirst = 0;
  let i = 0, tries = 0, note = "";
  let fix = null;
  const title = course ? `Variante ${course.k}/${course.n}` : learning ? "Apprendre" : "R\xE9vision";
  const label = () => {
    if (fix) return progress(`Coups rat\xE9s \xB7 encore ${fix.length}`, 1 - fix.length / Math.max(1, missed.length));
    const d = mine.filter((k) => k < i).length;
    progress(`${title}${learning ? ` \xB7 ma\xEEtrise ${streak2}/${MASTERY}` : ""} \xB7 coup ${Math.min(d + 1, mine.length)}/${mine.length}`, d / Math.max(1, mine.length));
  };
  const ask = () => {
    tries = 0;
    const fen = fenAt(line.uci, i);
    board.set(fen, { hl: lastOf(i) });
    board.interactive = true;
    label();
    const parts = [];
    const first = !fix && i === mine[0];
    if (first) parts.push(replay ? `<b>${esc(lineName(line))}</b><br>${streak2 ? `Encore une fois <b>sans faute</b> pour prouver que tu la ma\xEEtrises (${streak2}/${MASTERY}).` : "Rejoue toute la variante <b>de m\xE9moire</b>, sans faute cette fois."}` : learning ? `<b>${esc(lineName(line))}</b><br>Joue la ligne <b>tout seul</b>. Si tu sors de la ligne, tu as un 2e essai ; ensuite je joue le coup pour toi et on y reviendra \xE0 la fin.` : "R\xE9vision : rejoue la ligne <b>de m\xE9moire</b>.");
    if (first && line.partial) parts.push(`<span class="muted small">Variante longue, apprise par morceaux : tes coups 1 \xE0 ${line.partial.part} sur ${line.partial.total}.</span>`);
    if (note) parts.push(note);
    if (fix) parts.push(`On revient sur un coup rat\xE9. <b>Quel coup joues-tu ici ?</b>`);
    else if (!first) parts.push("\xC0 toi : quel est le coup suivant ?");
    msg(parts.join("<br>"));
    note = "";
    actions([]);
  };
  const advance = async () => {
    movesBar(line.uci, i);
    label();
    if (i >= N2) return endLine();
    if (fenAt(line.uci, i).split(" ")[1] !== rep.color) {
      board.interactive = false;
      board.set(fenAt(line.uci, i), { hl: lastOf(i) });
      await sleep2(i ? 550 : 300);
      if (learning && !replay) note += `${note ? "<br>" : ""}<b>Ton adversaire ${i ? "r\xE9pond" : "joue"} ${sanAt(i)}</b> : ${why(i)}`;
      i++;
      return advance();
    }
    ask();
  };
  const played = (k, good) => {
    const u = line.uci[k];
    const g = new Chess(fenAt(line.uci, k));
    g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    board.interactive = false;
    board.set(g.fen(), good ? { hl: [u.slice(0, 2), u.slice(2, 4)], mark: { sq: u.slice(2, 4), color: "#81b64c", sym: "\u2713" } } : { hl: [u.slice(0, 2), u.slice(2, 4)], arrow: u });
  };
  session = {
    onUser: (u) => {
      if (!board.interactive) return;
      const want = line.uci[i];
      if (u.slice(0, 4) === want.slice(0, 4)) {
        played(i, true);
        setTimeout(() => sfx("ok"), 120);
        if (fix) {
          fix.shift();
          note = `<b>\u2713 ${sanAt(i)}</b> : ${why(i)}`;
          return setTimeout(nextFix, 900);
        }
        if (tries && !missed.includes(i)) missed.push(i);
        note = learning && !replay ? `<b>\u2713 ${sanAt(i)}</b> : ${why(i)}` : `<b>\u2713 ${sanAt(i)}</b>`;
        i++;
        return setTimeout(advance, 500);
      }
      tries++;
      sfx("bad");
      shake($2("trBoard"));
      const fen = fenAt(line.uci, i);
      if (tries < 2) {
        board.set(fen, { hl: lastOf(i), mark: { sq: u.slice(2, 4), color: "#ca3431", sym: "\u2717" } });
        msg("Ce coup sort de la ligne. <b>R\xE9essaie</b> : il te reste un essai.", "bad");
        return;
      }
      played(i, false);
      const txt = `Rat\xE9 : le coup de la ligne est <b>${sanAt(i)}</b>. ${why(i)}`;
      if (fix) {
        fix.push(fix.shift());
        note = txt + "<br>On y reviendra encore.";
        msg(note, "bad");
        note = "";
        return setTimeout(nextFix, 2600);
      }
      if (!missed.includes(i)) missed.push(i);
      msg(txt + "<br>On y reviendra \xE0 la fin de la ligne.", "bad");
      note = `<b>\u2717 ${sanAt(i)}</b> (jou\xE9 pour toi) : ${why(i)}`;
      i++;
      setTimeout(advance, 2200);
    }
  };
  const endLine = () => {
    board.interactive = false;
    if (missed.length && !fix) {
      fix = [...missed].sort((a, b) => a - b);
      msg(`${note ? note + "<br>" : ""}Fin de la ligne. Tu as rat\xE9 <b>${missed.length} coup${missed.length > 1 ? "s" : ""}</b> : on y revient, sans aide.`);
      note = "";
      actions([["Rejouer les coups rat\xE9s \u2192", nextFix, true]]);
      label();
      return;
    }
    finish();
  };
  const nextFix = () => {
    if (!fix.length) return finish();
    i = fix[0];
    movesBar(line.uci, i);
    ask();
  };
  const finish = () => {
    board.interactive = false;
    session = null;
    movesBar(line.uci, N2);
    const day = today();
    const wasNew = !card.learned;
    const errors = missed.length;
    progress(`${title} \xB7 ${mine.length}/${mine.length}`, 1);
    if (learning) {
      const st = errors ? 0 : streak2 + 1;
      const fe = firstErrors ?? errors;
      if (st < MASTERY) {
        const again = () => quiz(rep, line, { learning, queue, course, run: run + 1, streak: st, firstErrors: fe });
        const dots = "\u25CF".repeat(st) + "\u25CB".repeat(MASTERY - st);
        msg(`${note ? note + "<br>" : ""}${errors ? `<b>Pas encore ma\xEEtris\xE9e</b> : ${errors} coup${errors > 1 ? "s" : ""} rat\xE9${errors > 1 ? "s" : ""} (corrig\xE9${errors > 1 ? "s" : ""}). On rejoue toute la variante de m\xE9moire.` : `<b>Sans faute !</b> Encore ${MASTERY - st} fois pour \xEAtre s\xFBr que tu la ma\xEEtrises.`}<br>Ma\xEEtrise : <b>${dots}</b>`, errors ? "bad" : "good");
        note = "";
        sfx(errors ? "bad" : "ok");
        actions([["\u21BB Rejouer la variante", again, true]]);
        return;
      }
      errorsFirst = fe;
    }
    card.learned = true;
    let grown = "";
    if (learning && line.partial) {
      card.part = line.partial.part + CHUNK;
      card.grow = true;
      grown = ` La suite de la variante (tes coups ${line.partial.part + 1} \xE0 ${Math.min(line.partial.total, line.partial.part + CHUNK)} sur ${line.partial.total}) s'ajoutera \xE0 ta prochaine r\xE9vision.`;
    } else if (learning) card.grow = false;
    const graded = learning ? errorsFirst : errors;
    if (graded === 0) {
      card.box = wasNew || learning ? 1 : Math.min(INTERVALS.length - 1, card.box + 1);
      card.ok++;
    } else {
      card.box = 0;
      card.ko++;
    }
    const days = Math.max(1, INTERVALS[card.box]);
    card.due = addDays(day, days);
    const when = `Prochaine r\xE9vision ${days === 1 ? "demain" : `dans ${days} jours`}.`;
    const fixedTxt = errors ? `Coups rat\xE9s corrig\xE9s (${errors}). ` : "";
    if (learning) msg(`${note ? note + "<br>" : ""}<b>${line.partial ? "D\xE9but de la variante ma\xEEtris\xE9 !" : "Variante ma\xEEtris\xE9e !"}</b> ${MASTERY} fois de suite sans faute. ${when}${grown}`, "good");
    else msg(`${note ? note + "<br>" : ""}<b>${errors ? "Ligne termin\xE9e !" : "Bravo, aucune erreur !"}</b> ${fixedTxt}${when}`, errors ? "" : "good");
    note = "";
    if (!errors || learning) setTimeout(() => {
      sfx("win");
      confetti($2("trEx"));
    }, 250);
    ST.notices = ST.notices.filter((n) => !(n.rep === rep.id && n.line === line.id));
    markActivity(wasNew ? { newId: line.id } : {});
    header();
    const next = queue?.shift();
    if (course && !next) msg(`<b>Variante ma\xEEtris\xE9e !</b> <b>Tu as appris toutes les variantes de ton r\xE9pertoire !</b> Elles reviendront dans les r\xE9visions des prochains jours.`, "good");
    actions(next ? [["Variante suivante \u2192", () => next(), true]] : [["\u21BB Recommencer", () => quiz(rep, line, { learning, course })], ["Termin\xE9", home, true]]);
  };
  advance();
}
async function startDaily({ reviewsOnly = false } = {}) {
  const all = await lines();
  const rep = activeRep();
  const run = () => {
    const t = todo(rep, all);
    const l = t.due[0] || (reviewsOnly ? null : t.fresh[0]);
    if (!l) return home();
    const review = !!t.due.length;
    startLearn(rep, l, { review, queue: [run] });
  };
  run();
}
async function startPlay(rep) {
  const all = await lines();
  const ls = leaves(all, rep.lines);
  openEx("Jouer contre l'adversaire");
  const played = [];
  const consistent = () => ls.filter((l) => l.uci.length >= played.length && played.every((u, k) => l.uci[k] === u));
  const step2 = async () => {
    const fen = fenAt(played, played.length);
    const cands = consistent();
    const last = played.length ? [played.at(-1).slice(0, 2), played.at(-1).slice(2, 4)] : [];
    movesBar(played, played.length);
    const going = cands.filter((l) => l.uci.length > played.length);
    const longest = Math.max(played.length, ...cands.map((l) => l.uci.length));
    progress(`Coup ${Math.floor(played.length / 2) + 1}`, played.length / Math.max(1, longest));
    if (!going.length) {
      board.interactive = false;
      board.set(fen, { hl: last });
      const l = cands[0];
      msg(`<b>Bravo !</b> Tu as jou\xE9 toute la variante \xAB ${esc(lineName(l))} \xBB.`, "good");
      setTimeout(() => {
        sfx("win");
        confetti($2("trEx"));
      }, 250);
      if (l) {
        const c = cardOf(rep, l.id);
        if (c.learned) c.ok++;
      }
      markActivity();
      header();
      return actions([["\u2714 Termin\xE9", home], ["Rejouer", () => startPlay(rep), true]]);
    }
    if (fen.split(" ")[1] !== rep.color) {
      board.interactive = false;
      board.set(fen, { hl: last });
      msg("L'adversaire r\xE9fl\xE9chit\u2026");
      await sleep2(500);
      const opts = [...new Set(going.map((l) => l.uci[played.length]))];
      played.push(opts[Math.floor(Math.random() * opts.length)]);
      return step2();
    }
    board.set(fen, { hl: last });
    board.interactive = true;
    msg("\xC0 toi de jouer.");
    actions([["\u{1F441} Montrer", () => board.set(fen, { hl: last, arrow: going[0].uci[played.length] })]]);
  };
  session = {
    onUser: (u) => {
      const fen = fenAt(played, played.length);
      const going = consistent().filter((l) => l.uci.length > played.length);
      const ok = going.find((l) => l.uci[played.length].slice(0, 4) === u.slice(0, 4));
      if (ok) {
        played.push(ok.uci[played.length]);
        board.interactive = false;
        setTimeout(step2, 250);
      } else {
        const want = going[0].uci[played.length];
        const g = new Chess(fen);
        const m = g.move({ from: want.slice(0, 2), to: want.slice(2, 4), promotion: want[4] });
        board.set(fen, { arrow: want, mark: { sq: u.slice(2, 4), color: "#ca3431", sym: "\u2717" } });
        msg(`Ce coup sort de ton r\xE9pertoire. Ici, ta variante joue <b>${sanFrSimple(m.san)}</b>.`, "bad");
        sfx("bad");
        shake($2("trBoard"));
        for (const l of going) {
          const c = cardOf(rep, l.id);
          if (c.learned) {
            c.box = 0;
            c.due = today();
          }
        }
        save();
      }
    }
  };
  step2();
}
function afterAnalysis(result) {
  if (!LINES2) return;
  const h = result.game?.headers || {};
  const me2 = (result.user || "").toLowerCase();
  const color = (h.White || "").toLowerCase() === me2 ? "w" : (h.Black || "").toLowerCase() === me2 ? "b" : null;
  if (!color) return;
  const opp = color === "w" ? h.Black : h.White;
  const uci = result.game.moves.map((m) => m.uci);
  for (const rep of ST.reps.filter((r) => r.color === color)) {
    const ls = leaves(LINES2, rep.lines);
    let cands = ls;
    for (let k = 0; k < uci.length; k++) {
      const going = cands.filter((l) => l.uci.length > k);
      if (!going.length) break;
      const next = going.filter((l) => l.uci[k] === uci[k]);
      const mine = k % 2 === 0 === (color === "w");
      if (!next.length) {
        if (mine) {
          const g = new Chess(fenAt(uci, k));
          const want = g.move({ from: going[0].uci[k].slice(0, 2), to: going[0].uci[k].slice(2, 4), promotion: going[0].uci[k][4] });
          const g2 = new Chess(fenAt(uci, k));
          const did = g2.move({ from: uci[k].slice(0, 2), to: uci[k].slice(2, 4), promotion: uci[k][4] });
          const text = `Contre ${opp}, tu as quitt\xE9 \xAB ${lineName(going[0])} \xBB au coup ${Math.floor(k / 2) + 1} : tu as jou\xE9 ${sanFrSimple(did.san)} au lieu de ${sanFrSimple(want.san)}.`;
          ST.notices.push({ rep: rep.id, line: going[0].id, text, game: result.id });
          for (const l of going) {
            const c = cardOf(rep, l.id);
            if (c.learned) c.due = today();
          }
        }
        break;
      }
      cands = next;
    }
  }
  ST.notices = ST.notices.slice(-20);
  save();
}
async function init() {
  if (!$2("tab-training")) return;
  shell();
  await lines();
  globalThis.__mark?.("variantes charg\xE9es");
  pushWidget();
  await home();
  globalThis.__mark?.("entra\xEEnement affich\xE9");
}
globalThis.Training = { init, afterAnalysis, home, open: () => {
  document.querySelector('.tab[data-tab="training"]')?.click();
}, refresh: () => {
  ST = load();
  pushWidget();
  if (!session) home();
  else header();
} };
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();

// web/host-mobile.mjs
var VERSION = true ? "2.0.0-web" : "2.0.0-android";
var ANALYSES_DIR = path_default.join(DATA_DIR, "analyses");
fs_default.mkdirSync(ANALYSES_DIR, { recursive: true });
var EXTRA_FILE = path_default.join(DATA_DIR, "games", "_liens.json");
var extraGames = () => readJSON(EXTRA_FILE, {});
var analysisFile = (key) => path_default.join(ANALYSES_DIR, String(key).replace(/[^a-zA-Z0-9_-]/g, "_") + ".json");
var engine = null;
var enginePromise = null;
function getEngine() {
  if (!enginePromise) {
    engine = new EnginePool();
    enginePromise = engine.start().then(() => engine).catch((e) => {
      enginePromise = null;
      throw e;
    });
  }
  return enginePromise;
}
var currentJob = null;
var COMMANDS = {
  async hello() {
    if (!await engineInstalled()) return { version: VERSION, engine: "Stockfish (\xE0 installer)", threads: 0, engines: 0, cores: navigator.hardwareConcurrency || 4, depth: DEPTH };
    const e = await getEngine();
    return { version: VERSION, engine: e.name, threads: e.threads, engines: e.size, cores: navigator.hardwareConcurrency || 4, depth: DEPTH };
  },
  async games({ user, refresh }, progress2) {
    const all = await getAllGames(user, (p) => progress2({ phase: "fetch", ...p }), { refresh });
    const analysed = new Set(fs_default.readdirSync(ANALYSES_DIR).map((f) => f.replace(/\.json$/, "")));
    const list = all.map((g) => ({ ...g.s, analysed: analysed.has(g.s.id) }));
    for (let i = 0; i < list.length; i += 400) progress2({ phase: "chunk", chunk: list.slice(i, i + 400) });
    return { count: list.length };
  },
  async find({ url, user }) {
    const r = await findGameByUrl(url, user);
    const extra = extraGames();
    extra[r.s.id] = { s: r.s, pgn: r.pgn };
    writeJSON(EXTRA_FILE, extra);
    return { user: r.user, s: r.s };
  },
  async analyse({ user, id, options = {}, force }, progress2, msgId) {
    const g = getGame(user, id) || extraGames()[id];
    if (!g) throw new Error("Partie inconnue : recharge la liste de tes parties.");
    const file2 = analysisFile(id);
    const meta = { id, user, s: g.s, pgn: g.pgn };
    if (!force) {
      const saved = readJSON(file2);
      if (saved && saved.positions && saved.game) return { ...saved, ...regrade(saved.game, saved.positions), cached: true };
    }
    if (currentJob) {
      currentJob.cancelled = true;
      engine?.clearQueue();
    }
    const job = { cancelled: false, msgId };
    currentJob = job;
    const e = await getEngine();
    const game = parseGame(g.pgn);
    progress2({ phase: "start", total: game.fens.length, game: { headers: game.headers, fens: game.fens, moves: game.moves }, opening: bookInfo(game.fens).opening });
    const t0 = Date.now();
    const res = await analyseGame(e, g.pgn, { cloud: false, ...options }, (step2) => progress2({ phase: "step", ...step2 }), () => job.cancelled);
    if (currentJob === job) currentJob = null;
    const result = {
      version: VERSION,
      ...meta,
      engine: e.name,
      depth: DEPTH,
      seconds: Math.round((Date.now() - t0) / 1e3),
      game: { headers: res.game.headers, fens: res.game.fens, moves: res.game.moves },
      opening: res.opening,
      positions: res.positions,
      grades: res.grades,
      summary: res.summary
    };
    writeJSON(file2, result);
    globalThis.Training?.afterAnalysis?.(result);
    return result;
  },
  async cancel() {
    if (currentJob) {
      currentJob.cancelled = true;
      engine?.clearQueue();
      currentJob = null;
    }
    return { ok: true };
  },
  async grade({ fen, uci, elo, prevMove, options = {} }) {
    const e = await getEngine();
    const opt = { cloud: false, ...options, priority: true };
    const pos = await analysePosition(e, fen, uci, opt);
    const g = new Chess(fen);
    const mv = g.move(uciMove(uci));
    const after = await analysePosition(e, g.fen(), null, opt);
    const grade = gradeMove({ pos, next: after, uci, color: mv.color, elo, inBook: false, prevGrade: null, prevMove });
    return { grade, before: slimPos(pos), after: slimPos(after) };
  }
};
async function handle(msg2, send) {
  const { rid, cmd } = msg2;
  const fn = COMMANDS[cmd];
  if (!fn) return send({ rid, error: `Commande inconnue : ${cmd}` });
  try {
    const data = await fn(msg2, (p) => send({ rid, progress: p }), rid);
    send({ rid, ok: true, data });
  } catch (e) {
    send({ rid, error: e.message || String(e), cancelled: !!e.cancelled });
  }
}
globalThis.MobileHost = { handle, loadOpenings, bookInfo, Chess, describe, sanFr, readJSON, writeJSON, DATA_DIR, ANALYSES_DIR, getEngine, engineInstalled, removeEngine };
globalThis.__mark?.("programme charg\xE9");
loadOpenings();
globalThis.__mark?.("ouvertures charg\xE9es");
function drawDiag() {
  const host = document.getElementById("tab-settings");
  if (!host) return;
  let box = document.getElementById("diagBox");
  if (!box) {
    box = document.createElement("div");
    box.id = "diagBox";
    box.className = "tr-card";
    host.appendChild(box);
  }
  let D = null;
  try {
    D = JSON.parse(localStorage.getItem("diag-demarrage-precedent") || "null");
  } catch {
  }
  const cur = globalThis.__diag;
  const s = (ms) => (ms / 1e3).toFixed(1).replace(".", ",") + " s";
  const fmt = (d) => {
    if (!d) return "\u2014";
    const tot = d.blocks.reduce((t, b) => t + b[1], 0);
    const big = d.blocks.slice().sort((a, b) => b[1] - a[1]).slice(0, 3).map((b) => `${s(b[1])} \xE0 ${s(b[0])}`).join(", ");
    return d.marks.map(([n, t]) => `${n} : ${s(t)}`).join(" \xB7 ") + `<br>Page fig\xE9e en tout : ${s(tot)}${big ? " (plus longs : " + big + ")" : ""}`;
  };
  box.innerHTML = `<div><b>D\xE9marrage (pour me signaler une lenteur)</b><div class="muted small">Cette fois : ${fmt(cur)}</div><div class="muted small" style="margin-top:4px">Fois pr\xE9c\xE9dente : ${fmt(D)}</div></div>`;
}
addEventListener("click", (e) => {
  if (e.target.closest?.(".tab[data-tab=settings]")) setTimeout(drawDiag, 0);
});
if (true) {
  const draw = async () => {
    const host = document.getElementById("tab-settings");
    if (!host) return;
    let box = document.getElementById("sfSetting");
    if (!box) {
      box = document.createElement("div");
      box.id = "sfSetting";
      box.className = "tr-card sf-setting";
      host.prepend(box);
    }
    const ok = await engineInstalled();
    box.innerHTML = `<div><b>Moteur d'analyse : Stockfish 19 Lite</b><div class="muted small">${ok ? "Install\xE9 dans ce navigateur (1,9 Mo). L\u2019analyse tourne sur ton appareil." : "Pas encore install\xE9 : il se t\xE9l\xE9charge la premi\xE8re fois que tu analyses une partie (1,9 Mo)."}</div></div>
      <button class="btn" id="sfAct">${ok ? "Supprimer" : "Installer"}</button>`;
    box.querySelector("#sfAct").onclick = async () => {
      if (ok) {
        if (!confirm("Supprimer le moteur Stockfish de ce navigateur ? Il faudra le ret\xE9l\xE9charger pour analyser.")) return;
        await removeEngine();
      } else {
        try {
          await getEngine();
        } catch {
        }
      }
      draw();
    };
  };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", draw);
  else draw();
  addEventListener("click", (e) => {
    if (e.target.closest?.(".tab[data-tab=settings]")) draw();
  });
}
/**
 * @license
 * Copyright (c) 2025, Jeff Hlywa (jhlywa@gmail.com)
 * All rights reserved.
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice,
 *    this list of conditions and the following disclaimer.
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the documentation
 *    and/or other materials provided with the distribution.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
 * AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
 * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
 * ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT OWNER OR CONTRIBUTORS BE
 * LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
 * CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
 * SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
 * INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
 * CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
 * ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
 * POSSIBILITY OF SUCH DAMAGE.
 */
