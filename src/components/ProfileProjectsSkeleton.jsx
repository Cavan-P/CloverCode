/**
 * Loading placeholder.
 * @module components/ProfileProjectsSkeleton
 */
import ProgramCardsSkeleton from './ProgramCardsSkeleton';
import { PROGRAM_PAGE_SIZE } from '../lib/programPagination';

/**
 * Placeholder for a profile's projects.
 * @function ProfileProjectsSkeleton
 * @memberof module:components/ProfileProjectsSkeleton~
 */
export default function ProfileProjectsSkeleton() {
  return <ProgramCardsSkeleton count={PROGRAM_PAGE_SIZE} />;
}
