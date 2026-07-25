/** @type {import("tailwindcss").Config} */
module.exports = {
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "var(--primary-color)",
          light: "var(--primary-light)",
          dark: "var(--primary-dark)",
          surface: "var(--primary-surface)",
        },
        app: {
          background: "var(--background-solid)",
          surface: "var(--card-bg)",
          border: "var(--card-border)",
          text: "var(--text-primary)",
          muted: "var(--text-secondary)",
        },
      },
      borderRadius: {
        button: "10px",
        card: "16px",
      },
      boxShadow: {
        card: "var(--card-shadow)",
        "card-hover": "var(--card-shadow-hover)",
        focus: "var(--focus-ring)",
      },
      transitionDuration: {
        theme: "300ms",
        hover: "150ms",
      },
    },
  },
};
