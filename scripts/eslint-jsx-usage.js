/**
 * ESLint's core no-unused-vars rule does not count JSX tag names as variable
 * references. This local rule supplies that reference so imported components
 * and icon components used in JSX are reported correctly.
 */
export default {
  meta: { type: "problem", schema: [], messages: {} },
  create(context) {
    const sourceCode = context.sourceCode ?? context.getSourceCode();

    const markTagReference = (name) => {
      if (name.type === "JSXIdentifier") {
        if (/^[A-Z]/.test(name.name)) sourceCode.markVariableAsUsed(name.name, name);
        return;
      }
      if (name.type === "JSXMemberExpression") markTagReference(name.object);
    };

    return {
      JSXOpeningElement(node) {
        markTagReference(node.name);
      },
    };
  },
};
