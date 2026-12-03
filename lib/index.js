export const name = 'dsh-go-wuwiii-link'

export function pairingUrl(ctx) {
  const webServer = ctx.get('webServer')
  const connection = ctx.get('connection')
  if (!webServer || !connection || typeof connection.authenticatedUrl !== 'function')
    throw new Error('DSH local web connection is unavailable')

  const origin = new URL(webServer.getOrigin())
  if (origin.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(origin.hostname) || origin.username || origin.password || origin.port === '0')
    throw new Error('DSH Go must be running on a local loopback endpoint')

  const url = new URL(connection.authenticatedUrl(`${origin.origin}/`))
  if (url.origin !== origin.origin || url.pathname !== '/' || url.username || url.password || url.hash
    || [...url.searchParams].length !== 1 || !url.searchParams.get('token'))
    throw new Error('DSH did not issue a valid local pairing address')
  return url.href
}

export function apply(ctx) {
  ctx.inject(['dshGo'], (host) => {
    host.dshGo.panel('phone-link', {
      view: (_scope, caps) => {
        const zh = !caps?.locale || caps.locale.startsWith('zh')
        return {
          type: 'stack',
          children: [
            { type: 'text', text: zh
              ? '在呜异屋手机端「我的 DSH」中粘贴配对地址。两款应用须装在同一台手机上，并保持 DSH Go 引擎运行。'
              : 'Paste the pairing address into Wuwiii > My DSH on the same phone. Keep the DSH Go engine running.' },
            { type: 'actions', items: [{ label: zh ? '复制配对地址' : 'Copy pairing address', action: 'copy', icon: 'copy', style: 'primary' }] },
          ],
        }
      },
      actions: {
        copy: (_scope, event) => {
          const url = pairingUrl(ctx)
          const zh = !event?.locale || event.locale.startsWith('zh')
          return [{ type: 'copy', text: url }, { type: 'toast', text: zh ? '地址已复制，请到呜异屋粘贴' : 'Copied. Paste in Wuwiii.' }]
        },
      },
    })
  })
}
