import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import ts from "typescript";
import { expect, it } from "vitest";

// Discrete game actions cannot acquire an independent click or hold path outside the Kit action
// root: every root is the game's (bindGameActionRoot), and controls bind through the Kit.
it("binds game actions through the Kit action root while preserving capture-only admission", () => {
  const binding = "src/ui/dom/actionBinding.ts";
  const bypasses: string[] = [];
  const captures: string[] = [];
  const files = readdirSync("src", { recursive: true, withFileTypes: true })
    .filter(
      (entry) => entry.isFile() && entry.name.endsWith(".ts") && !entry.name.endsWith(".test.ts"),
    )
    .map((entry) => join(entry.parentPath, entry.name).replaceAll("\\", "/"));
  for (const path of files) {
    const file = ts.createSourceFile(
      path,
      readFileSync(path, "utf8"),
      ts.ScriptTarget.Latest,
      true,
    );
    const at = (node: ts.Node) =>
      `${path}:${file.getLineAndCharacterOfPosition(node.getStart()).line + 1}`;
    const visit = (node: ts.Node): void => {
      if (
        ts.isCallExpression(node) &&
        ts.isPropertyAccessExpression(node.expression) &&
        node.expression.name.text === "addEventListener" &&
        node.arguments[0] !== undefined &&
        ts.isStringLiteral(node.arguments[0]) &&
        node.arguments[0].text === "click"
      ) {
        if (path === binding) {
          // Click containment, which never dispatches an action.
        } else if (
          path === "src/ui/dom/modalLifecycle.ts" &&
          node.arguments[2]?.kind === ts.SyntaxKind.TrueKeyword
        ) {
          captures.push(path);
        } else {
          bypasses.push(at(node));
        }
      }
      if (
        ts.isImportDeclaration(node) &&
        ts.isStringLiteral(node.moduleSpecifier) &&
        node.moduleSpecifier.text.endsWith("/holdActions") &&
        node.importClause?.isTypeOnly !== true &&
        node.importClause?.namedBindings !== undefined &&
        ts.isNamedImports(node.importClause.namedBindings) &&
        node.importClause.namedBindings.elements.some((element) => !element.isTypeOnly)
      ) {
        bypasses.push(`${at(node)}:independent hold dispatcher`);
      }
      if (
        ts.isIdentifier(node) &&
        node.text === "createActionRoot" &&
        ts.isCallExpression(node.parent) &&
        path !== binding
      ) {
        bypasses.push(`${at(node)}:action root without the game's hold time and router`);
      }
      if (
        ts.isBinaryExpression(node) &&
        ts.isPropertyAccessExpression(node.left) &&
        node.left.name.text === "onclick"
      ) {
        bypasses.push(`${path}:onclick`);
      }
      ts.forEachChild(node, visit);
    };
    visit(file);
  }
  expect(bypasses).toEqual([]);
  expect(captures).toEqual(["src/ui/dom/modalLifecycle.ts"]);
});
