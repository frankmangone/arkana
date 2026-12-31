export function mount(el) {
  const text = document.createElement("p");
  text.textContent = "A fixture embed.";
  text.style.padding = "1rem";
  el.append(text);
  return () => text.remove();
}
