// Safe inside a <script> block.
const js = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c")

/** A button opening KKiaPay's widget, posting the transaction back to `action`. */
export function kkiapayButton(input: {
  label: string
  action: string
  token: string
  options: Record<string, unknown>
}) {
  return `<button id="kkiapay" type="button">${input.label}</button>
<form id="kk" method="post" action="${input.action}"><input type="hidden" name="token" value="${input.token}"><input type="hidden" name="transactionId"></form>
<script src="https://cdn.kkiapay.me/k.js"></script>
<script>
document.getElementById("kkiapay").onclick = function () { openKkiapayWidget(${js(input.options)}) }
addSuccessListener(function (response) {
  var form = document.getElementById("kk")
  form.transactionId.value = response.transactionId
  form.submit()
})
</script>`
}
