import React from 'react';
import {
  BookMarked,
  BookOpen,
  Box,
  Circle,
  Coffee,
  Download,
  Edit3,
  Flame,
  Gem,
  Music,
  Orbit,
  Pill,
  Pin,
  Shapes,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { ContextActionIconKey, PrimitiveKind, StickerKey } from '../../types';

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
    case 'pin':
      return <Pin size={size} />;
    case 'export':
      return <Download size={size} />;
    case 'delete':
      return <Trash2 size={size} />;
    default:
      return null;
  }
};
