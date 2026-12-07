module.exports = {
  content: ["./app/**/*.js", "./components/**/*.js", "./lib/**/*.js"],
  theme: { extend: {
    colors: { ink: "#14213D", plum: "#0B1F4B", rose: "#FF6B00", blush: "#FFF4EC", line: "#DDE3EE" },
    fontFamily: { head: ["var(--font-head)", "serif"], body: ["var(--font-body)", "sans-serif"] },
  } },
  plugins: [],
};
