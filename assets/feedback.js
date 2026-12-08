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
    // 减少动效时瞬时到位：smooth 滚动要退化成 auto（票 03）
    function reduceMotion() {
      try {
        return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      } catch (e) { return false }
    }
    // 按元素位置自己算滚动，不走原生锚点跳转：把目标放到视口中间，
    // 已经在视口里可见就不动，省得整页无谓抖一下。
    function centerOn(el) {
      if (!el) return
      try {
        var vh = window.innerHeight || document.documentElement.clientHeight
        var r = el.getBoundingClientRect()
        if (r.top >= 0 && r.bottom <= vh) return
        var top = (window.pageYOffset || document.documentElement.scrollTop || 0) + r.top - Math.max(16, (vh - r.height) / 2)
        var max = (document.documentElement.scrollHeight || 0) - vh
        if (top > max) top = max
        if (top < 0) top = 0
        window.scrollTo({ top: top, behavior: reduceMotion() ? "auto" : "smooth" })
      } catch (e) {
        try { window.scrollTo(0, el.getBoundingClientRect().top + (window.pageYOffset || 0) - 40) } catch (e2) {}
      }
    }
    function setInvalid(on) {
      if (on) {
        message.setAttribute("aria-invalid", "true")
        centerOn(message.closest(".field") || message)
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
      try { from = new URL(document.referrer).pathname.split("/").pop() || "index" } catch (e) { from = "index" }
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

    // 失败分三类说人话：连不上 / 没通过校验或发得太频繁 / 服务器出错。
    // 不把后端的英文原话甩给用户；也不在其实没发出去时说“内容已保留”这种话。
    function failureMessage(err) {
      var status = Number(err && err.status) || 0
      if (!status) return text(
        "网络连接失败，这次没发出去。你写的内容还在输入框里，检查网络后再点一次发送。",
        "Couldn't reach the server, so nothing was sent. Your text is still in the box. Check your connection and press send again."
      )
      if (status === 429) return text(
        "发得太频繁了，这次没发出去。等 10 分钟再点发送，内容还在输入框里。",
        "Too many attempts, so nothing was sent. Wait 10 minutes, then press send again. Your text is still in the box."
      )
      if (status === 413) return text(
        "这条反馈太长，没发出去。删到 3000 字以内再点发送，内容还在输入框里。",
        "This feedback is too long, so nothing was sent. Trim it under 3000 characters, then press send again. Your text is still in the box."
      )
      if (status >= 500) return text(
        "服务器出错了，这次没发出去。你写的内容还在输入框里，过一会儿再点一次发送。",
        "The server had a problem, so nothing was sent. Your text is still in the box. Try sending again in a bit."
      )
      return text(
        "提交没通过，这次没发出去。内容还在输入框里，改一下再发送。",
        "The submission was rejected, so nothing was sent. Your text is still in the box. Adjust it and send again."
      )
    }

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
      showResult("", text("正在发送", "Sending"))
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
          if (!res.ok) {
            var err = new Error("HTTP " + res.status)
            err.status = res.status
            throw err
          }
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
        showResult("err", failureMessage(err))
      }).finally(function () {
        submit.removeAttribute("aria-busy")
        submit.style.minWidth = ""
        submit.disabled = false
      })
    })
  })
})()
