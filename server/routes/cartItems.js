const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../config/auth');
const db = require('../config/db');
const { v4: uuidv4 } = require('uuid');

router.get('/', authenticateToken, (req, res, next) => {
  db.query("SELECT * FROM cart_items", (error, result) => {
    if (error) {
      return res.status(500).json({ error: error.message });
    }
    res.json(result);
  });
});

router.post('/', authenticateToken, (req, res, next) => {
  try {
    const { itemId, cartId, quantity } = req.body;

    if (!itemId || !cartId) {
      return res.status(400).json({ error: 'itemId and cartId are required' });
    }

    const qty = quantity || 1;

    db.query("SELECT * FROM cart_items WHERE StoreItemID = ? AND CartID = ?", [itemId, cartId], (error, results) => {
      if (error) {
        return res.status(500).json({ error: 'Error adding/updating cart item' });
      }
      if (results.length > 0) {
        db.query("UPDATE cart_items SET Quantity = Quantity + ? WHERE CartItemID = ?", [qty, results[0].CartItemID], (updateError) => {
          if (updateError) {
            return res.status(500).json({ error: 'Error adding/updating cart item' });
          }
          res.json({ success: true, message: 'Item quantity updated in cart' });
        });
      } else {
        const CartItemID = uuidv4().substring(0, 20);
        db.query("INSERT INTO cart_items (CartItemID, CartID, StoreItemID, Quantity) VALUES (?, ?, ?, ?)", [CartItemID, cartId, itemId, qty], (insertError) => {
          if (insertError) {
            return res.status(500).json({ error: 'Error adding/updating cart item' });
          }
          res.status(201).json({ success: true, message: 'Item added to cart successfully' });
        });
      }
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/', authenticateToken, (req, res, next) => {
  try {
    const { itemId, cartId, amount } = req.body;

    if (!itemId || !cartId) {
      return res.status(400).json({ error: 'itemId and cartId are required' });
    }

    const removeAmount = amount || 1;

    db.query("SELECT * FROM cart_items WHERE StoreItemID = ? AND CartID = ?", [itemId, cartId], (error, results) => {
      if (error) {
        return res.status(500).json({ error: 'Error removing item from cart' });
      }
      if (results.length === 0) {
        return res.json({ success: false, message: 'Item not found in cart' });
      }

      const existingItem = results[0];
      const newQuantity = Math.max(existingItem.Quantity - removeAmount, 0);

      if (newQuantity === 0) {
        db.query("DELETE FROM cart_items WHERE CartItemID = ?", [existingItem.CartItemID], (deleteError) => {
          if (deleteError) {
            return res.status(500).json({ error: 'Error removing item from cart' });
          }
          res.json({ success: true, message: 'Item removed from cart successfully' });
        });
      } else {
        db.query("UPDATE cart_items SET Quantity = ? WHERE CartItemID = ?", [newQuantity, existingItem.CartItemID], (updateError) => {
          if (updateError) {
            return res.status(500).json({ error: 'Error removing item from cart' });
          }
          res.json({ success: true, message: 'Item quantity reduced in cart' });
        });
      }
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/', authenticateToken, (req, res, next) => {
  try {
    const { itemId, cartId, quantity } = req.body;

    if (!itemId || !cartId || quantity === undefined) {
      return res.status(400).json({ error: 'itemId, cartId, and quantity are required' });
    }

    const newQuantity = Math.max(quantity, 0);

    db.query("UPDATE cart_items SET Quantity = ? WHERE StoreItemID = ? AND CartID = ?", [newQuantity, itemId, cartId], (updateError) => {
      if (updateError) {
        return res.status(500).json({ error: 'Error updating cart item' });
      }
      res.json({ success: true, message: 'Cart item count updated' });
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/package/:id', authenticateToken, (req, res, next) => {
  const { id } = req.params;
  db.query("DELETE FROM cart_items WHERE PackageID = ?", [id], (error) => {
    if (error) {
      return res.status(500).json({ error: error.message });
    }
    db.query("DELETE FROM package WHERE PackageID = ?", [id], (packageError) => {
      if (packageError) {
        return res.status(500).json({ error: 'Failed to remove package' });
      }
      res.json({ message: 'Cart item and package deleted successfully' });
    });
  });
});

router.delete('/cart/:id', authenticateToken, (req, res, next) => {
  const { id } = req.params;
  db.query("DELETE FROM cart_items WHERE CartID = ?", [id], (error) => {
    if (error) {
      return res.status(500).json({ error: error.message });
    }
    res.json({ success: true, message: 'Cart items deleted successfully' });
  });
});

module.exports = router;
