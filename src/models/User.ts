import {
  Table,
  Column,
  Model,
  PrimaryKey,
  Default,
  AllowNull,
  Unique,
  HasMany,
  DataType,
  CreatedAt,
} from "sequelize-typescript";
import { ChatMember } from "./ChatMember";

@Table({ tableName: "users", timestamps: false })
export class User extends Model {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  declare id: string;

  @AllowNull(false)
  @Unique
  @Column(DataType.STRING(50))
  declare username: string;

  @AllowNull(false)
  @Unique
  @Column(DataType.STRING(255))
  declare email: string;

  @Default(DataType.NOW)
  @Column(DataType.DATE)
  declare created_at: Date;

  @HasMany(() => ChatMember, "user_id")
  declare chatMemberships: ChatMember[];
}
