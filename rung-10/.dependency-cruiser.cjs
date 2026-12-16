module.exports = {
  forbidden: [
    {
      name: "types-imports-nothing",
      comment: "The shared course vocabulary has no runtime or package dependencies.",
      severity: "error",
      from: { path: "^src/format/types/" },
      to: { pathNot: "^src/format/types/" }
    },
    {
      name: "no-circular-dependencies",
      severity: "error",
      from: {},
      to: { circular: true }
    }
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: { extensions: [".ts", ".js"] }
  }
};
