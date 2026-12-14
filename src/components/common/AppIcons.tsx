import React from 'react';
import {
  Atom,
  BookMarked,
  BookOpen,
  Box,
  Circle,
  Code2,
  Coffee,
  Compass,
  Download,
  Edit3,
  Flame,
  Gem,
  Globe,
  Orbit,
  PenLine,
  Pill,
  Shapes,
  Sparkles,
  Trash2,
  Music,
} from 'lucide-react';
import type { ContextActionIconKey, PrimitiveKind, StickerKey, SubjectIconKey } from '../../types';

export const SubjectIcon: React.FC<{ iconKey?: SubjectIconKey; size?: number; color?: string }> = ({
  iconKey = 'book',
  size = 14,
  color,
}) => {
  const style = color ? { color, flexShrink: 0 } : { flexShrink: 0 };
  switch (iconKey) {
    case 'math':
      return <Compass size={size} style={style} />;
    case 'globe':
      return <Globe size={size} style={style} />;
    case 'code':
      return <Code2 size={size} style={style} />;
    case 'atom':
      return <Atom size={size} style={style} />;
    case 'pen':
      return <PenLine size={size} style={style} />;
    default:
      return <BookOpen size={size} style={style} />;
  }
};

export const StickerIcon: React.FC<{ sticker: StickerKey; size?: number }> = ({
  sticker,
  size = 13,
}) => {
  switch (sticker) {
    case 'sparkle':
      return <Sparkles size={size} />;
    case 'focus':
      return <Flame size={size} />;
    case 'coffee':
      return <Coffee size={size} />;
    case 'music':
      return <Music size={size} />;
  }
};

export const PrimitiveIcon: React.FC<{ kind: PrimitiveKind; size?: number }> = ({
  kind,
  size = 14,
}) => {
  switch (kind) {
    case 'torusknot':
      return <Shapes size={size} />;
    case 'icosahedron':
      return <Gem size={size} />;
    case 'torus':
      return <Orbit size={size} />;
    case 'sphere':
      return <Circle size={size} />;
    case 'box':
      return <Box size={size} />;
    case 'capsule':
      return <Pill size={size} />;
  }
};

export const ContextActionIcon: React.FC<{ iconKey?: ContextActionIconKey; size?: number }> = ({
  iconKey,
  size = 14,
}) => {
  switch (iconKey) {
    case 'read':
      return <BookOpen size={size} />;
    case 'edit':
      return <Edit3 size={size} />;
    case 'bookmark':
      return <BookMarked size={size} />;
    case 'export':
      return <Download size={size} />;
    case 'delete':
      return <Trash2 size={size} />;
    default:
      return null;
  }
};
