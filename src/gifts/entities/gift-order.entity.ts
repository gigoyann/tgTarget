import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Gift } from './gift.entity';

export type GiftOrderStatus = 'pending' | 'sent';

@Entity('gift_orders')
export class GiftOrder {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @Column()
  giftId: number;

  /** pending = ожидает отправки, sent = подарок отправлен */
  @Column({ type: 'varchar', length: 16, default: 'pending' })
  status: GiftOrderStatus;

  /** Telegram ID получателя (по умолчанию = покупатель) */
  @Column({ type: 'varchar', length: 64, nullable: true })
  recipientTelegramId: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  sentAt: Date | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @ManyToOne(() => Gift, (g) => g.orders, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'giftId' })
  gift: Gift;

  @CreateDateColumn()
  createdAt: Date;
}
