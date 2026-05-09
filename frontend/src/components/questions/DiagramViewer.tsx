import { useState } from 'react'

interface Props {
  imagePath: string
  alt?: string
}

export default function DiagramViewer({ imagePath, alt = 'Question diagram' }: Props) {
  const [open, setOpen] = useState(false)
  const src = `/static/images/${imagePath}`

  return (
    <>
      <div className="my-4">
        <img
          src={src}
          alt={alt}
          className="max-h-48 rounded border border-gray-200 cursor-zoom-in object-contain"
          onClick={() => setOpen(true)}
        />
        <p className="text-xs text-gray-400 mt-1">Click image to enlarge</p>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <img
            src={src}
            alt={alt}
            className="max-w-full max-h-full rounded shadow-xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  )
}
