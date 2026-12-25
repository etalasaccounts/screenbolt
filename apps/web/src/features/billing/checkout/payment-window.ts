declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        callbacks: { onSuccess: () => void; onPending: () => void; onError: () => void; onClose: () => void },
      ) => void
    }
  }
}

export interface PaymentSettings {
  clientKey: string
  isProduction: boolean
}

function loadScript({ clientKey, isProduction }: PaymentSettings): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `https://app.${isProduction ? '' : 'sandbox.'}midtrans.com/snap/snap.js`
    script.dataset.clientKey = clientKey
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('The payment window did not load'))
    document.head.append(script)
  })
}

/** Loads the payment window of Midtrans once, and answers with a function that opens it and waits for the outcome. */
export async function loadPaymentWindow(settings: PaymentSettings) {
  if (!window.snap) await loadScript(settings)
  const { snap } = window
  if (!snap) throw new Error('The payment window did not load')

  return (token: string): Promise<'finished' | 'failed' | 'closed'> =>
    new Promise((resolve) => {
      snap.pay(token, {
        onSuccess: () => resolve('finished'),
        onPending: () => resolve('finished'),
        onError: () => resolve('failed'),
        onClose: () => resolve('closed'),
      })
    })
}
