const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen'
]

const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety'
]

function convertUnderThousand(n: number): string {
  const parts: string[] = []
  const hundreds = Math.floor(n / 100)
  const remainder = n % 100

  if (hundreds > 0) {
    parts.push(`${ONES[hundreds]} Hundred`)
  }
  if (remainder > 0) {
    if (remainder < 20) {
      parts.push(ONES[remainder])
    } else {
      const ten = Math.floor(remainder / 10)
      const one = remainder % 10
      parts.push(one > 0 ? `${TENS[ten]} ${ONES[one]}` : TENS[ten])
    }
  }
  return parts.join(' ')
}

function integerToIndianWords(num: number): string {
  if (num === 0) return 'Zero'
  const parts: string[] = []

  const crore = Math.floor(num / 10000000)
  num %= 10000000
  const lakh = Math.floor(num / 100000)
  num %= 100000
  const thousand = Math.floor(num / 1000)
  num %= 1000

  if (crore > 0) parts.push(`${integerToIndianWords(crore)} Crore`)
  if (lakh > 0) parts.push(`${convertUnderThousand(lakh)} Lakh`)
  if (thousand > 0) parts.push(`${convertUnderThousand(thousand)} Thousand`)
  if (num > 0) parts.push(convertUnderThousand(num))

  return parts.join(' ')
}

/**
 * Converts a monetary amount into Indian numbering system words.
 * Example: 12180 -> "Indian Rupees Twelve Thousand One Hundred Eighty Only"
 */
export function amountToIndianWords(amount: number): string {
  if (!Number.isFinite(amount) || amount < 0) {
    return 'Indian Rupees Zero Only'
  }
  const rounded = Math.round(amount * 100) / 100
  const rupees = Math.floor(rounded)
  const paise = Math.round((rounded - rupees) * 100)

  const rupeeWords = integerToIndianWords(rupees)
  if (paise > 0) {
    const paiseWords = convertUnderThousand(paise)
    return `Indian Rupees ${rupeeWords} and ${paiseWords} Paise Only`
  }
  return `Indian Rupees ${rupeeWords} Only`
}
