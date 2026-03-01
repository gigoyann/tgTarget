import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

export interface RaffleParticipant {
  telegramId: string;
  displayName: string; // @username или firstName или "Участник"
}

@Entity('raffles')
export class Raffle {
  @PrimaryGeneratedColumn()
  id: number;

  /** Время проведения розыгрыша (день, 18:00) */
  @Column({ type: 'timestamptz' })
  drawAt: Date;

  /** До 100 участников: { telegramId, displayName } */
  @Column({ type: 'jsonb', default: [] })
  participants: RaffleParticipant[];

  @CreateDateColumn()
  createdAt: Date;
}
