/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useRef, useState, useEffect, useCallback } from 'react';
import html2canvas from 'html2canvas';
import { motion } from 'motion/react';
import { Plus, Download, LineChart, CornerRightDown, Edit, Trash2, GripVertical } from 'lucide-react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface Point {
  id: string;
  x: number;
  y: number;
  segmentId: number;
}

// SortableItem component for @dnd-kit
function SortableItem({ point, index, editingIndex, startEdit, saveEdit, deletePoint, editX, setEditX, editY, setEditY }: {
  point: Point;
  index: number;
  editingIndex: number | null;
  startEdit: (index: number) => void;
  saveEdit: (index: number) => void;
  deletePoint: (index: number) => void;
  editX: string;
  setEditX: (value: string) => void;
  editY: string;
  setEditY: (value: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: point.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className="flex items-center justify-between bg-gray-50 p-2 rounded-md shadow-sm"
    >
      {editingIndex === index ? (
        <div className="flex gap-2 items-center">
          <input
            type="number"
            value={editX}
            onChange={(e) => setEditX(e.target.value)}
            className="w-16 p-1 border border-gray-300 rounded-md"
          />
          <input
            type="number"
            value={editY}
            onChange={(e) => setEditY(e.target.value)}
            className="w-16 p-1 border border-gray-300 rounded-md"
          />
          <button
            onClick={() => saveEdit(index)}
            className="text-blue-500 hover:text-blue-700 transition duration-200 text-sm"
          >
            저장
          </button>
        </div>
      ) : (
        <span className="font-mono text-gray-700">({point.x}, {point.y})</span>
      )}
      <div className="flex items-center gap-2">
        <button
          onClick={() => (editingIndex === index ? saveEdit(index) : startEdit(index))}
          className="text-gray-500 hover:text-gray-700 transition duration-200"
        >
          {editingIndex === index ? <Edit size={16} /> : <Edit size={16} />}
        </button>
        <button
          onClick={() => deletePoint(index)}
          className="text-red-500 hover:text-red-700 transition duration-200"
        >
          <Trash2 size={16} />
        </button>
        <span {...listeners} {...attributes} className="cursor-grab text-gray-400 hover:text-gray-600">
          <GripVertical size={16} />
        </span>
      </div>
    </li>
  );
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [points, setPoints] = useState<Point[]>([]);
  const [currentX, setCurrentX] = useState<string>('');
  const [currentY, setCurrentY] = useState<string>('');
  const [drawingEnabled, setDrawingEnabled] = useState<boolean>(true);
  const [segmentId, setSegmentId] = useState<number>(0);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editX, setEditX] = useState<string>('');
  const [editY, setEditY] = useState<string>('');

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw coordinate system
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 1;

    // X-axis
    ctx.beginPath();
    ctx.moveTo(0, canvas.height / 2);
    ctx.lineTo(canvas.width, canvas.height / 2);
    ctx.stroke();

    // Y-axis
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 0);
    ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.stroke();

    // Draw points and lines
    ctx.strokeStyle = '#3b82f6'; // Blue for lines
    ctx.fillStyle = '#ef4444'; // Red for points
    ctx.lineWidth = 2;

    // Define coordinate range
    const coordRange = 16; // X and Y axis from -16 to 16
    const totalCoordUnits = coordRange * 2; // Total units across the canvas (e.g., 32)

    // Calculate pixel size per coordinate unit
    const unitPixelSize = Math.min(canvas.width, canvas.height) / totalCoordUnits;
    for (let i = -coordRange; i <= coordRange; i++) {
      const xPos = canvas.width / 2 + i * unitPixelSize;
      const yPos = canvas.height / 2 - i * unitPixelSize; // Y-axis is inverted in canvas

      // Minor grid lines
      ctx.strokeStyle = '#f0f0f0';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(xPos, 0);
      ctx.lineTo(xPos, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, yPos);
      ctx.lineTo(canvas.width, yPos);
      ctx.stroke();

      // Major grid lines (every 5 units)
      if (i % 5 === 0) {
        ctx.strokeStyle = '#d0d0d0'; // Darker color for major grid
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(xPos, 0);
        ctx.lineTo(xPos, canvas.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, yPos);
        ctx.lineTo(canvas.width, yPos);
        ctx.stroke();
      }
    }

    // Draw X-axis
    ctx.strokeStyle = '#a0a0a0';
    ctx.lineWidth = 1.5; // Slightly thicker axis
    ctx.beginPath();
    ctx.moveTo(0, canvas.height / 2);
    ctx.lineTo(canvas.width, canvas.height / 2);
    ctx.stroke();

    // Draw Y-axis
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 0);
    ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.stroke();

    // Draw origin label
    ctx.fillStyle = '#333';
    ctx.font = '12px Inter';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText('0', canvas.width / 2 - 5, canvas.height / 2 + 5);

    // Draw unit markings
    ctx.font = '10px Inter';
    ctx.fillStyle = '#555';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    // X-axis markings
    for (let i = -Math.floor(coordRange / 5) * 5; i <= Math.floor(coordRange / 5) * 5; i += 5) { // Mark every 5 units
      if (i === 0) continue;
      const xPos = Math.round(canvas.width / 2 + i * unitPixelSize); // Round for better alignment
      ctx.fillText(i.toString(), xPos, canvas.height / 2 + 5);
    }

    // Y-axis markings
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = -Math.floor(coordRange / 5) * 5; i <= Math.floor(coordRange / 5) * 5; i += 5) { // Mark every 5 units
      if (i === 0) continue;
      const yPos = Math.round(canvas.height / 2 - i * unitPixelSize); // Round for better alignment
      ctx.fillText(i.toString(), canvas.width / 2 - 5, yPos);
    }

    // Draw axis labels
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText('X', canvas.width - 15, canvas.height / 2 - 5);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText('Y', canvas.width / 2 - 5, 15);

    // Draw points and lines
    ctx.strokeStyle = '#3b82f6'; // Blue for lines
    ctx.fillStyle = '#ef4444'; // Red for points
    ctx.lineWidth = 2;

    let prevPoint: Point | null = null;
    for (let i = 0; i < points.length; i++) {
      const point = points[i];
      const canvasX = canvas.width / 2 + point.x * unitPixelSize;
      const canvasY = canvas.height / 2 - point.y * unitPixelSize;

      // Draw point
      ctx.beginPath();
      ctx.arc(canvasX, canvasY, 4, 0, Math.PI * 2);
      ctx.fill();

      // Draw line if drawingEnabled and part of the same segment
      if (prevPoint && point.segmentId === prevPoint.segmentId) {
        ctx.beginPath();
        ctx.moveTo(canvas.width / 2 + prevPoint.x * unitPixelSize, canvas.height / 2 - prevPoint.y * unitPixelSize);
        ctx.lineTo(canvasX, canvasY);
        ctx.stroke();
      }
      prevPoint = point;
    }
  }, [points]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      draw();
    }
  }, [draw]);

  const addPoint = () => {
    const x = parseFloat(currentX);
    const y = parseFloat(currentY);

    if (!isNaN(x) && !isNaN(y)) {
      setPoints((prevPoints) => [
        ...prevPoints,
        { id: `point-${Date.now()}-${Math.random()}`, x, y, segmentId: drawingEnabled ? segmentId : segmentId + 1 },
      ]);
      setCurrentX('');
      setCurrentY('');
      if (!drawingEnabled) {
        setSegmentId((prev) => prev + 1);
      }
    }
  };

  const handleSaveImage = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const image = await html2canvas(canvas);
    const link = document.createElement('a');
    link.href = image.toDataURL('image/png');
    link.download = 'coordinate-drawing.png';
    link.click();
  };

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (active.id !== over?.id) {
      setPoints((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over?.id);

        return arrayMove(items, oldIndex, newIndex);
      });
    }
  }

  const startEdit = (index: number) => {
    setEditingIndex(index);
    setEditX(points[index].x.toString());
    setEditY(points[index].y.toString());
  };

  const saveEdit = (index: number) => {
    const newX = parseFloat(editX);
    const newY = parseFloat(editY);

    if (!isNaN(newX) && !isNaN(newY)) {
      setPoints((prevPoints) =>
        prevPoints.map((point, i) =>
          i === index ? { ...point, x: newX, y: newY } : point
        )
      );
      setEditingIndex(null);
      setEditX('');
      setEditY('');
    }
  };

  const deletePoint = (index: number) => {
    setPoints(points.filter((_, i) => i !== index));
    if (editingIndex === index) {
      setEditingIndex(null);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex flex-col items-center justify-center p-4 font-sans"
    >
      <h1 className="text-4xl font-extrabold text-gray-800 mb-8 tracking-tight">
        좌표평면 그림 그리기
      </h1>

      <div className="flex flex-col lg:flex-row gap-8 w-full max-w-6xl">
        {/* Controls */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="bg-white p-6 rounded-2xl shadow-xl flex-shrink-0 lg:w-1/4 flex flex-col gap-4 border border-gray-100"
        >
          <h2 className="text-2xl font-semibold text-gray-700 mb-2">좌표 입력</h2>
          <div className="flex gap-2">
            <input
              id="x-coordinate-input"
              type="number"
              placeholder="X 좌표"
              value={currentX}
              onChange={(e) => setCurrentX(e.target.value)}
              className="w-24 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400 focus:border-transparent transition duration-200"
            />
            <input
              id="y-coordinate-input"
              type="number"
              placeholder="Y 좌표"
              value={currentY}
              onChange={(e) => setCurrentY(e.target.value)}
              className="w-24 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-400 focus:border-transparent transition duration-200"
            />
          </div>
          <button
            id="add-point-button"
            onClick={addPoint}
            className="w-full bg-blue-600 text-white p-3 rounded-lg hover:bg-blue-700 transition duration-200 flex items-center justify-center gap-2 shadow-md"
          >
            <Plus size={20} /> 점 추가
          </button>

          <div className="border-t border-gray-200 pt-4 mt-4">
            <h2 className="text-2xl font-semibold text-gray-700 mb-2">설정</h2>
            <button
              id="toggle-drawing-button"
              onClick={() => setDrawingEnabled(!drawingEnabled)}
              className={`w-full p-3 rounded-lg transition duration-200 flex items-center justify-center gap-2 shadow-md ${drawingEnabled ? 'bg-emerald-500 hover:bg-emerald-600 text-white' : 'bg-yellow-500 hover:bg-yellow-600 text-white'}`}
            >
              {drawingEnabled ? <LineChart size={20} /> : <CornerRightDown size={20} />} 
              {drawingEnabled ? '선 잇기 활성화' : '새로운 선 시작'}
            </button>
          </div>

          <button
            id="save-image-button"
            onClick={handleSaveImage}
            className="w-full bg-indigo-600 text-white p-3 rounded-lg hover:bg-indigo-700 transition duration-200 flex items-center justify-center gap-2 shadow-md mt-4"
          >
            <Download size={20} /> 이미지 저장
          </button>
        </motion.div>

        {/* Canvas */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="relative bg-white rounded-2xl shadow-xl flex-1 aspect-square border border-gray-100 overflow-hidden"
        >
          <canvas ref={canvasRef} className="w-full h-full"></canvas>
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center text-gray-300 text-sm">
            <span className="absolute top-2 left-2 hidden">Y+</span>
            <span className="absolute bottom-2 right-2 hidden">X+</span>
            <span className="absolute top-1/2 left-2 -translate-y-1/2 hidden">0</span>
          </div>
        </motion.div>

        {/* Point List */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="bg-white p-6 rounded-2xl shadow-xl flex-shrink-0 lg:w-1/4 flex flex-col gap-4 border border-gray-100"
        >
          <h2 className="text-2xl font-semibold text-gray-700 mb-2">추가된 점</h2>
          <div className="flex-1 overflow-y-auto max-h-64">
            {points.length === 0 ? (
              <p className="text-gray-500">아직 추가된 점이 없습니다.</p>
            ) : (
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={points.map(p => p.id)} strategy={verticalListSortingStrategy}>
                  <ul className="space-y-2">
                    {points.map((point, index) => (
                      <SortableItem
                        key={point.id}
                        point={point}
                        index={index}
                        editingIndex={editingIndex}
                        startEdit={startEdit}
                        saveEdit={saveEdit}
                        deletePoint={deletePoint}
                        editX={editX}
                        setEditX={setEditX}
                        editY={editY}
                        setEditY={setEditY}
                      />
                    ))}
                  </ul>
                </SortableContext>
              </DndContext>
            )}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
