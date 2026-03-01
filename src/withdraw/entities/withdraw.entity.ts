import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

export type WithdrawStatus = 'pending' | 'approved' | 'rejected';

@Entity('withdraw_requests')
export class WithdrawRequest {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount: string;

  @Column({ type: 'varchar', length: 512, nullable: true })
  wallet: string | null;

  @Column({ type: 'varchar', length: 32, default: 'pending' })
  status: WithdrawStatus;

  @Column({ type: 'timestamptz', nullable: true })
  processedAt: Date | null;

  @Column({ nullable: true })
  processedByAdminId: number | null;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => User, { eager: true })
  @JoinColumn({ name: 'userId' })
  user: User;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'processedByAdminId' })
  processedBy: User | null;
}
