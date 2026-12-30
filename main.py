from fastapi import Depends, FastAPI
from models import Product
from database import session, engine
import database_models
from sqlalchemy.orm import Session


app = FastAPI()

database_models.base.metadata.create_all(bind=engine)

@app.get("/")
def greet():
    return "Welcome to FastShelf"

products = [
    Product(id=1, name="mobile",description="A smartphone",price=39999, quantity=50),
    Product(id=2, name="laptop", description="A Laptop", price=99999, quantity=100)
]

def get_db():
    db = session()

    try:
        yield db
    finally:
        db.close()


def init_db():
    db = session()
    count = db.query(database_models.Product).count()
    
    if count == 0:
        for p in products:
            db.query(database_models.Product(**p.model_dump()))

    db.commit()


@app.get("/products")
#dependency injection
def get_all_products(db: Session=Depends(get_db)):
    db_products = db.query(database_models.Product).all()

    return db_products

@app.get("/products/{id}")
def get_product(id:int, db: Session=Depends(get_db)):

    db_product = db.query(database_models.Product).filter(database_models.Product.id == id).first()

    if db_product:
        return db_product

    return "Product not found"

@app.post("/products")
def add_product(p: Product, db: Session=Depends(get_db)):
    db.add(database_models.Product(**p.model_dump()))

    db.commit()

    return p

@app.patch("/products/{id}")
def update_product(id:int, p: Product, db: Session=Depends(get_db)):
    db_product = db.query(database_models.Product).filter(database_models.Product.id == id).first()
    if db_product:
        db_product.name = p.name
        db_product.description = p.description
        db_product.price = p.price
        db_product.quantity = p.quantity

        db.commit() #don't forget to commit😅

        return "Updated successfully!"

    else:
        return "Product not found"

    @app.delete("/products/{id}")
    def delete_product(id:int, db: Session=Depends(get_db)):
        db_product = db.query(database_models.Product).filter(database_models.Product.id == id).first()

        if db_product:
            db.delete(db_product)
            db.commit() #yeah commitment is important

            return "product deleted sucessfully!"
        else:
            return "Product not found!"
