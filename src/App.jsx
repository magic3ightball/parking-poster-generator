import { useState, useRef, useEffect } from 'react'
import { Stage, Layer, Image, Text, Arrow, Line, Transformer } from 'react-konva'
import useImage from 'use-image'
import './App.css'

// Image component
function CanvasImage({ src, width, height }) {
  const [image] = useImage(src)

  useEffect(() => {
    console.log('Image loaded:', image)
  }, [image])

  if (!image) {
    console.log('Image not loaded yet')
    return null
  }

  return (
    <Image
      image={image}
      width={width}
      height={height}
      listening={false}
    />
  )
}

// Text component with transformer
function EditableText({ text, x, y, id, isSelected, onSelect, onChange, onDelete }) {
  const textRef = useRef()
  const trRef = useRef()

  useEffect(() => {
    if (isSelected && trRef.current && textRef.current) {
      trRef.current.nodes([textRef.current])
      trRef.current.getLayer().batchDraw()
    }
  }, [isSelected])

  return (
    <>
      <Text
        ref={textRef}
        text={text}
        x={x}
        y={y}
        fontSize={20}
        fill="#000000"
        padding={10}
        draggable
        onClick={() => onSelect(id)}
        onTap={() => onSelect(id)}
        onDblClick={() => {
          const newText = prompt('Edit text:', text)
          if (newText !== null) {
            onChange(id, newText)
          }
        }}
      />
      {isSelected && (
        <Transformer
          ref={trRef}
          boundBoxFunc={(oldBox, newBox) => {
            if (newBox.width < 50 || newBox.height < 20) {
              return oldBox
            }
            return newBox
          }}
        />
      )}
    </>
  )
}

function App() {
  const [uploadedImage, setUploadedImage] = useState(null)
  const [canvasSize, setCanvasSize] = useState({ width: 800, height: 600 })
  const [activeTool, setActiveTool] = useState(null)
  const [texts, setTexts] = useState([])
  const [arrows, setArrows] = useState([])
  const [lines, setLines] = useState([])
  const [currentLine, setCurrentLine] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [arrowStart, setArrowStart] = useState(null)
  const stageRef = useRef()
  const isDrawing = useRef(false)

  // Handle image upload
  const handleImageUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const img = new window.Image()
      img.onload = () => {
        const maxWidth = 1000
        const scale = Math.min(maxWidth / img.width, 1)
        const newWidth = img.width * scale
        const newHeight = img.height * scale

        console.log('Setting canvas size:', newWidth, newHeight)
        setCanvasSize({ width: newWidth, height: newHeight })
        setUploadedImage(event.target.result)
      }
      img.src = event.target.result
    }
    reader.readAsDataURL(file)
  }

  // Add text
  const addText = () => {
    const newText = {
      id: Date.now(),
      text: 'Double-click to edit',
      x: 100,
      y: 100
    }
    setTexts([...texts, newText])
  }

  // Update text
  const updateText = (id, newText) => {
    setTexts(texts.map(t => t.id === id ? { ...t, text: newText } : t))
  }

  // Handle arrow tool
  const handleMouseDown = (e) => {
    if (activeTool === 'arrow') {
      const stage = e.target.getStage()
      const pos = stage.getPointerPosition()
      setArrowStart(pos)
    } else if (activeTool === 'draw') {
      isDrawing.current = true
      const stage = e.target.getStage()
      const pos = stage.getPointerPosition()
      setCurrentLine([pos.x, pos.y])
    }
  }

  const handleMouseMove = (e) => {
    if (activeTool === 'draw' && isDrawing.current) {
      const stage = e.target.getStage()
      const pos = stage.getPointerPosition()
      setCurrentLine([...currentLine, pos.x, pos.y])
    }
  }

  const handleMouseUp = (e) => {
    if (activeTool === 'arrow' && arrowStart) {
      const stage = e.target.getStage()
      const pos = stage.getPointerPosition()
      const newArrow = {
        id: Date.now(),
        points: [arrowStart.x, arrowStart.y, pos.x, pos.y]
      }
      setArrows([...arrows, newArrow])
      setArrowStart(null)
      setActiveTool(null)
    } else if (activeTool === 'draw' && isDrawing.current) {
      isDrawing.current = false
      if (currentLine.length > 0) {
        setLines([...lines, { id: Date.now(), points: currentLine }])
        setCurrentLine([])
      }
    }
  }

  // Delete selected object
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        setTexts(texts.filter(t => t.id !== selectedId))
        setArrows(arrows.filter(a => a.id !== selectedId))
        setLines(lines.filter(l => l.id !== selectedId))
        setSelectedId(null)
        e.preventDefault()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedId, texts, arrows, lines])

  // Clear annotations
  const clearAnnotations = () => {
    setTexts([])
    setArrows([])
    setLines([])
    setSelectedId(null)
  }

  // Download canvas
  const downloadPoster = () => {
    if (!stageRef.current) return

    const uri = stageRef.current.toDataURL({ pixelRatio: 2 })
    const link = document.createElement('a')
    link.download = 'parking-poster.png'
    link.href = uri
    link.click()
  }

  return (
    <div className="app-container">
      <h1>Parking Poster Generator</h1>

      <div className="controls">
        <div className="upload-section">
          <h2>Upload Map Screenshot</h2>
          <input
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
          />
          <p className="helper-text">
            {uploadedImage ? 'Image uploaded' : 'No image uploaded'}
          </p>
        </div>

        <div className="toolbar">
          <h2>Editing Tools</h2>
          <div className="tool-buttons">
            <button onClick={addText} className="tool-btn">
              + Add Text
            </button>
            <button
              onClick={() => setActiveTool(activeTool === 'arrow' ? null : 'arrow')}
              className={`tool-btn ${activeTool === 'arrow' ? 'active' : ''}`}
            >
              Add Arrow
            </button>
            <button
              onClick={() => setActiveTool(activeTool === 'draw' ? null : 'draw')}
              className={`tool-btn ${activeTool === 'draw' ? 'active' : ''}`}
            >
              {activeTool === 'draw' ? 'Stop Drawing' : 'Draw'}
            </button>
            <button onClick={clearAnnotations} className="tool-btn clear-btn">
              Clear Annotations
            </button>
          </div>
        </div>

        <button
          onClick={downloadPoster}
          disabled={!uploadedImage}
          className="download-btn"
        >
          Download Poster (PNG)
        </button>
      </div>

      <div className="canvas-section">
        <h2>Canvas</h2>
        {!uploadedImage && (
          <div className="empty-state">
            Upload map image to start editing
          </div>
        )}
        {uploadedImage && (
          <Stage
            ref={stageRef}
            width={canvasSize.width}
            height={canvasSize.height}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onClick={(e) => {
              if (e.target === e.target.getStage()) {
                setSelectedId(null)
              }
            }}
            style={{ border: '2px solid #ddd', borderRadius: '8px' }}
          >
            <Layer>
              <CanvasImage
                src={uploadedImage}
                width={canvasSize.width}
                height={canvasSize.height}
              />

              {texts.map((t) => (
                <EditableText
                  key={t.id}
                  id={t.id}
                  text={t.text}
                  x={t.x}
                  y={t.y}
                  isSelected={t.id === selectedId}
                  onSelect={setSelectedId}
                  onChange={updateText}
                />
              ))}

              {arrows.map((arrow) => (
                <Arrow
                  key={arrow.id}
                  points={arrow.points}
                  stroke="#ff0000"
                  strokeWidth={3}
                  fill="#ff0000"
                  pointerLength={10}
                  pointerWidth={10}
                  onClick={() => setSelectedId(arrow.id)}
                  onTap={() => setSelectedId(arrow.id)}
                  opacity={selectedId === arrow.id ? 0.7 : 1}
                />
              ))}

              {lines.map((line) => (
                <Line
                  key={line.id}
                  points={line.points}
                  stroke="#ff0000"
                  strokeWidth={3}
                  lineCap="round"
                  lineJoin="round"
                  onClick={() => setSelectedId(line.id)}
                  onTap={() => setSelectedId(line.id)}
                  opacity={selectedId === line.id ? 0.7 : 1}
                />
              ))}

              {currentLine.length > 0 && (
                <Line
                  points={currentLine}
                  stroke="#ff0000"
                  strokeWidth={3}
                  lineCap="round"
                  lineJoin="round"
                />
              )}
            </Layer>
          </Stage>
        )}
      </div>
    </div>
  )
}

export default App
