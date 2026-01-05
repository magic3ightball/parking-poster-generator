import { useState } from 'react'
import { Tldraw, AssetRecordType } from 'tldraw'
import 'tldraw/tldraw.css'
import './App.css'

function App() {
  const [editor, setEditor] = useState(null)

  // Handle image upload
  const handleImageUpload = async (e) => {
    const file = e.target.files[0]
    if (!file || !editor) return

    const reader = new FileReader()
    reader.onload = async (event) => {
      const imageUrl = event.target.result

      // Create image asset
      const assetId = AssetRecordType.createId()
      const img = new Image()

      img.onload = () => {
        // Add the image as an asset
        editor.createAssets([
          {
            id: assetId,
            type: 'image',
            typeName: 'asset',
            props: {
              name: file.name,
              src: imageUrl,
              w: img.width,
              h: img.height,
              mimeType: file.type,
              isAnimated: false,
            },
            meta: {},
          },
        ])

        // Create an image shape
        editor.createShape({
          type: 'image',
          x: 0,
          y: 0,
          props: {
            assetId: assetId,
            w: img.width,
            h: img.height,
          },
        })

        // Zoom to fit
        editor.zoomToFit()
      }

      img.src = imageUrl
    }
    reader.readAsDataURL(file)
  }

  // Download poster
  const downloadPoster = async () => {
    if (!editor) return

    const shapeIds = editor.getCurrentPageShapeIds()
    if (shapeIds.size === 0) return

    const blob = await editor.toImage([...shapeIds], {
      format: 'png',
      background: true,
    })

    if (!blob) return

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'parking-poster.png'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div style={{ position: 'fixed', inset: 0, display: 'flex', flexDirection: 'column' }}>
      <div style={{
        padding: '1rem',
        background: '#fff',
        borderBottom: '1px solid #ddd',
        display: 'flex',
        gap: '1rem',
        alignItems: 'center',
        flexWrap: 'wrap'
      }}>
        <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Parking Poster Generator</h1>

        <input
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          style={{ padding: '0.5rem' }}
        />

        <button
          onClick={downloadPoster}
          disabled={!editor}
          style={{
            padding: '0.5rem 1rem',
            background: '#0066ff',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: editor ? 'pointer' : 'not-allowed',
            fontSize: '1rem'
          }}
        >
          Download Poster (PNG)
        </button>

        <p style={{ margin: 0, color: '#666', fontSize: '0.9rem' }}>
          Upload an image, then use the tools to add text, arrows, and drawings
        </p>
      </div>

      <div style={{ flex: 1 }}>
        <Tldraw onMount={setEditor} />
      </div>
    </div>
  )
}

export default App
