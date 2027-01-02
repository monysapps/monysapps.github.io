// Where people pay you. Put your links between the quotes. While a link is empty, its buttons stay hidden.
{
  const TIPS = "";    // your tip page, like https://ko-fi.com/yourname
  const EDITS = "";   // where people order clip edits, like https://ko-fi.com/yourname/commissions

  const links = { tips: TIPS, edits: EDITS };
  for (const part of document.querySelectorAll("[data-pay]")) {
    const url = links[part.dataset.pay];
    if (!/^https:\/\//.test(url || "")) continue;
    const a = part.matches("a") ? part : part.querySelector("a.pay");
    a.href = url; a.target = "_blank"; a.rel = "noopener"; part.hidden = false;
  }
}
