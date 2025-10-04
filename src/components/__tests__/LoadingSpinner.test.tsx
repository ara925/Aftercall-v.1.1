import React from 'react';
import { render, screen } from '@testing-library/react';
import LoadingSpinner, {
  InlineSpinner,
  PageLoadingSpinner,
  CardLoadingSpinner,
  TableLoadingSpinner,
  ButtonSpinner
} from '../LoadingSpinner';

describe('LoadingSpinner', () => {
  describe('LoadingSpinner', () => {
    it('should render with default props', () => {
      render(<LoadingSpinner />);

      const spinner = screen.getByRole('img', { hidden: true }); // Loader2Icon is an SVG
      expect(spinner).toBeInTheDocument();
      expect(spinner).toHaveClass('h-6', 'w-6', 'animate-spin', 'text-blue-600');
    });

    it('should render with custom size', () => {
      render(<LoadingSpinner size="lg" />);

      const spinner = screen.getByRole('img', { hidden: true });
      expect(spinner).toHaveClass('h-8', 'w-8');
    });

    it('should render with custom className', () => {
      render(<LoadingSpinner className="custom-class" />);

      const container = screen.getByRole('img', { hidden: true }).parentElement?.parentElement;
      expect(container).toHaveClass('custom-class');
    });

    it('should render with text', () => {
      render(<LoadingSpinner text="Loading..." />);

      expect(screen.getByText('Loading...')).toBeInTheDocument();
    });

    it('should render in fullscreen mode', () => {
      render(<LoadingSpinner fullScreen />);

      const overlay = screen.getByRole('img', { hidden: true }).closest('.fixed');
      expect(overlay).toBeInTheDocument();
      expect(overlay).toHaveClass('fixed', 'inset-0');
    });
  });

  describe('InlineSpinner', () => {
    it('should render with default props', () => {
      render(<InlineSpinner />);

      const spinner = screen.getByRole('img', { hidden: true });
      expect(spinner).toHaveClass('h-4', 'w-4', 'animate-spin');
    });

    it('should render with custom size', () => {
      render(<InlineSpinner size="md" />);

      const spinner = screen.getByRole('img', { hidden: true });
      expect(spinner).toHaveClass('h-6', 'w-6');
    });

    it('should render with custom className', () => {
      render(<InlineSpinner className="custom-class" />);

      const spinner = screen.getByRole('img', { hidden: true });
      expect(spinner).toHaveClass('custom-class');
    });
  });

  describe('PageLoadingSpinner', () => {
    it('should render with default text', () => {
      render(<PageLoadingSpinner />);

      expect(screen.getByText('Loading...')).toBeInTheDocument();
      const container = screen.getByText('Loading...').closest('.min-h-screen');
      expect(container).toBeInTheDocument();
    });

    it('should render with custom text', () => {
      render(<PageLoadingSpinner text="Please wait..." />);

      expect(screen.getByText('Please wait...')).toBeInTheDocument();
    });
  });

  describe('CardLoadingSpinner', () => {
    it('should render without text', () => {
      render(<CardLoadingSpinner />);

      const container = screen.getByRole('img', { hidden: true }).closest('.py-12');
      expect(container).toBeInTheDocument();
    });

    it('should render with text', () => {
      render(<CardLoadingSpinner text="Loading card..." />);

      expect(screen.getByText('Loading card...')).toBeInTheDocument();
    });
  });

  describe('TableLoadingSpinner', () => {
    it('should render with default text', () => {
      render(<TableLoadingSpinner />);

      expect(screen.getByText('Loading data...')).toBeInTheDocument();
      const container = screen.getByText('Loading data...').closest('.py-8');
      expect(container).toBeInTheDocument();
    });
  });

  describe('ButtonSpinner', () => {
    it('should render with correct classes', () => {
      render(<ButtonSpinner />);

      const spinner = screen.getByRole('img', { hidden: true });
      expect(spinner).toHaveClass('h-4', 'w-4', 'animate-spin', 'mr-2');
    });
  });
});