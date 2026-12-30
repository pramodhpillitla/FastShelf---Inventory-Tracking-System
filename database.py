from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

db_url="postgresql+psycopg2://postgres:2302@localhost:5432/fastshelf"

engine = create_engine(db_url)
session = sessionmaker(autoflush=False, autocommit=False, bind=engine)

