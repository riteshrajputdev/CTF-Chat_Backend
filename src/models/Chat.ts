import {
  Table,
  Column,
  Model,
  PrimaryKey,
  Default,
  AllowNull,
  HasMany,
  DataType,
  Is,
} from "sequelize-typescript";
import { ChatMember } from "./ChatMember";

@Table({ tableName: "chats", timestamps: false })
export class Chat extends Model {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  declare id: string;

  @AllowNull(false)
  @Default("direct")
  @Is("chatType", (value: string) => {
    if (!["direct", "group"].includes(value)) {
      throw new Error("type must be direct or group");
    }
  })
  @Column(DataType.STRING(10))
  declare type: "direct" | "group";

  @AllowNull(true)
  @Column(DataType.STRING(100))
  declare name: string | null;

  @Default(DataType.NOW)
  @Column(DataType.DATE)
  declare created_at: Date;

  @HasMany(() => ChatMember, "chat_id")
  declare members: ChatMember[];
}
