/* CultivatED — feedback form */
(function () {
  "use strict"

  document.addEventListener("DOMContentLoaded", function () {
    var form = document.getElementById("feedback-form")
    if (!form) return
    var status = document.getElementById("feedback-count")
    var message = form.elements.message
    var submit = form.querySelector(".feedback-submit")
    var result = document.getElementById("feedback-status")
    var source = form.elements.source
    var langField = form.elements.lang

    function currentLang() {
      try { return localStorage.getItem("ce-lang") === "zh" ? "zh" : "en" } catch (e) { return "en" }
    }
    function text(zh, en) { return currentLang() === "zh" ? zh : en }
    function setPlaceholders() {
      form.querySelectorAll("[data-placeholder-zh]").forEach(function (el) {
        el.setAttribute("placeholder", el.getAttribute("data-placeholder-" + currentLang()))
      })
    }
    function updateCount() {
      if (status) status.textContent = String(message.value.length)
      if (message.getAttribute("aria-invalid")) setInvalid(false)
    }
    function setInvalid(on) {
      if (on) {
        message.setAttribute("aria-invalid", "true")
        try {
          var bad = message.closest(".field") || message
          bad.scrollIntoView({ block: "center", behavior: "smooth" })
        } catch (e) {}
        message.setAttribute("aria-describedby", "feedback-count feedback-status")
      } else {
        message.removeAttribute("aria-invalid")
        message.setAttribute("aria-describedby", "feedback-count")
      }
    }
    function showResult(kind, html) {
      result.className = "form-status " + kind
      result.innerHTML = html
    }

    var from = new URLSearchParams(window.location.search).get("from")
    if (!from) {
      try { from = new URL(document.referrer).pathname.split("/").pop() || "index.html" } catch (e) { from = "index.html" }
    }
    source.value = from.replace(/[^a-zA-Z0-9._/-]/g, "").slice(0, 120)
    langField.value = currentLang()
    setPlaceholders()
    updateCount()
    message.addEventListener("input", updateCount)
    document.addEventListener("ce:langchange", function () {
      langField.value = currentLang()
      setPlaceholders()
    })

    form.addEventListener("submit", function (e) {
      e.preventDefault()
      var body = String(message.value || "").trim()
      if (!body) {
        showResult("err", text("请先写下反馈内容。", "Please write your feedback first."))
        setInvalid(true)
        message.focus()
        return
      }
      if (body.length > 3000) {
        showResult("err", text("反馈不能超过 3000 字。", "Feedback cannot exceed 3000 characters."))
        setInvalid(true)
        message.focus()
        return
      }

      submit.style.minWidth = submit.offsetWidth + "px"
      submit.setAttribute("aria-busy", "true")
      submit.disabled = true
      showResult("", text("正在发送…", "Sending…"))
      fetch("https://cultivated-upload.netlify.app/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: String(form.elements.name.value || "").trim(),
          contact: String(form.elements.contact.value || "").trim(),
          message: body,
          source: source.value,
          lang: currentLang(),
          website: String(form.elements.website.value || "")
        })
      }).then(function (res) {
        return res.json().catch(function () { return {} }).then(function (data) {
          if (!res.ok) throw new Error(data.error || text("发送失败，请稍后再试。", "Could not send. Please try again."))
          return data
        })
      }).then(function (data) {
        var issue = data.issueUrl ? ' <a href="' + data.issueUrl + '" target="_blank" rel="noopener">' + text("查看公开 Issue →", "View public Issue →") + "</a>" : ""
        showResult("ok", text("发送成功，谢谢你的反馈。" + issue, "Sent. Thank you." + issue))
        var keptSource = source.value
        form.reset()
        source.value = keptSource
        langField.value = currentLang()
        updateCount()
      }).catch(function (err) {
        showResult("err", String(err.message || text("网络不行，反馈内容已保留。", "Network failed. Your feedback is still here.")))
      }).finally(function () {
        submit.removeAttribute("aria-busy")
        submit.style.minWidth = ""
        submit.disabled = false
      })
    })
  })
})()
