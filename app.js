const exprEl = document.getElementById("expr");
const resultEl = document.getElementById("result");
const nodesEl = document.getElementById("nodes");
const depthEl = document.getElementById("depth");
const preEl = document.getElementById("pre");
const inEl = document.getElementById("in");
const postEl = document.getElementById("post");
const errorEl = document.getElementById("error");
const canvas = document.getElementById("ast");
const ctx = canvas.getContext("2d");

function tokenize(input) {
  const tokens = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let num = ch;
      i += 1;
      while (i < input.length && /[0-9.]/.test(input[i])) {
        num += input[i];
        i += 1;
      }
      tokens.push({ type: "num", value: Number(num) });
      continue;
    }
    if ("+-*/()".includes(ch)) {
      tokens.push({ type: ch, value: ch });
      i += 1;
      continue;
    }
    throw new Error(`Unexpected character: ${ch}`);
  }
  return tokens;
}

function parse(tokens) {
  let pos = 0;

  function peek() {
    return tokens[pos];
  }

  function consume(type) {
    const tok = tokens[pos];
    if (!tok || tok.type !== type) throw new Error(`Expected '${type}'`);
    pos += 1;
    return tok;
  }

  function parseFactor() {
    const tok = peek();
    if (!tok) throw new Error("Unexpected end of input");

    if (tok.type === "num") {
      pos += 1;
      return { type: "num", value: tok.value };
    }

    if (tok.type === "(") {
      consume("(");
      const node = parseExpr();
      consume(")");
      return node;
    }

    throw new Error(`Unexpected token: ${tok.type}`);
  }

  function parseTerm() {
    let node = parseFactor();
    while (peek() && ["*", "/"].includes(peek().type)) {
      const op = consume(peek().type).type;
      node = { type: "op", op, left: node, right: parseFactor() };
    }
    return node;
  }

  function parseExpr() {
    let node = parseTerm();
    while (peek() && ["+", "-"].includes(peek().type)) {
      const op = consume(peek().type).type;
      node = { type: "op", op, left: node, right: parseTerm() };
    }
    return node;
  }

  const ast = parseExpr();
  if (pos < tokens.length) throw new Error("Unexpected trailing tokens");
  return ast;
}

function evaluate(node) {
  if (node.type === "num") return node.value;
  const l = evaluate(node.left);
  const r = evaluate(node.right);
  if (node.op === "+") return l + r;
  if (node.op === "-") return l - r;
  if (node.op === "*") return l * r;
  return l / r;
}

function countNodes(node) {
  if (!node) return 0;
  if (node.type === "num") return 1;
  return 1 + countNodes(node.left) + countNodes(node.right);
}

function depth(node) {
  if (!node) return 0;
  if (node.type === "num") return 1;
  return 1 + Math.max(depth(node.left), depth(node.right));
}

function preorder(node, out = []) {
  if (!node) return out;
  out.push(node.type === "num" ? node.value : node.op);
  preorder(node.left, out);
  preorder(node.right, out);
  return out;
}

function inorder(node, out = []) {
  if (!node) return out;
  if (node.type === "num") {
    out.push(node.value);
    return out;
  }
  out.push("(");
  inorder(node.left, out);
  out.push(node.op);
  inorder(node.right, out);
  out.push(")");
  return out;
}

function postorder(node, out = []) {
  if (!node) return out;
  postorder(node.left, out);
  postorder(node.right, out);
  out.push(node.type === "num" ? node.value : node.op);
  return out;
}

function drawTree(node) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!node) return;

  const d = depth(node);
  const positions = new Map();

  function layout(n, x, y, spread) {
    const id = crypto.randomUUID();
    positions.set(id, { n, x, y });
    if (n.type === "op") {
      const childY = y + 90;
      layout(n.left, x - spread, childY, spread * 0.55);
      layout(n.right, x + spread, childY, spread * 0.55);
    }
    return id;
  }

  const rootId = layout(node, canvas.width / 2, 50, Math.max(40, canvas.width / (2 ** d)));

  for (const { n, x, y } of positions.values()) {
    if (n.type === "op") {
      const children = [...positions.values()].filter((p) => p.n === n.left || p.n === n.right);
      children.forEach((child) => {
        ctx.beginPath();
        ctx.strokeStyle = "#4c4a5f";
        ctx.moveTo(x, y + 14);
        ctx.lineTo(child.x, child.y - 14);
        ctx.stroke();
      });
    }
  }

  for (const { n, x, y } of positions.values()) {
    const label = n.type === "num" ? String(n.value) : n.op;
    ctx.beginPath();
    ctx.fillStyle = n.type === "num" ? "#8fd4ff" : "#ffd58f";
    ctx.arc(x, y, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#101012";
    ctx.font = "bold 14px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x, y + 1);
  }

  return rootId;
}

function run() {
  errorEl.textContent = "";
  try {
    const tokens = tokenize(exprEl.value);
    const ast = parse(tokens);
    const value = evaluate(ast);

    resultEl.textContent = Number.isFinite(value) ? value.toFixed(4).replace(/\.0+$/, "") : String(value);
    nodesEl.textContent = String(countNodes(ast));
    depthEl.textContent = String(depth(ast));

    preEl.textContent = preorder(ast).join(" ");
    inEl.textContent = inorder(ast).join(" ");
    postEl.textContent = postorder(ast).join(" ");

    drawTree(ast);
  } catch (err) {
    errorEl.textContent = err.message;
    resultEl.textContent = "-";
    nodesEl.textContent = "0";
    depthEl.textContent = "0";
    preEl.textContent = "";
    inEl.textContent = "";
    postEl.textContent = "";
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
}

document.getElementById("parseBtn").addEventListener("click", run);
document.getElementById("sampleBtn").addEventListener("click", () => {
  const samples = [
    "(3 + 5) * (2 + 4) - 7 / 2",
    "18 / (3 + 3) + (9 - 2) * 4",
    "(12 - 5) * (8 / 2) + 11"
  ];
  exprEl.value = samples[Math.floor(Math.random() * samples.length)];
  run();
});

exprEl.addEventListener("input", run);
run();
